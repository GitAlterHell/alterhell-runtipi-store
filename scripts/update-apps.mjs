#!/usr/bin/env node
/**
 * Checks upstream projects for new releases and bumps the app definition
 * (config.json version / tipi_version / updated_at, docker-compose.yml image
 * tag, README table and, for custom-built images, the UPSTREAM_REF pin in
 * the docker-publish workflow). Commits and pushes when something changed.
 * The push then triggers tests and the image build automatically.
 */
import { execSync } from "node:child_process";
import fs from "node:fs";

const APPS = [
  {
    id: "spotify-release-list",
    upstream: "jakubito/spotify-release-list",
    image: "ghcr.io/gitalterhell/alterhell-runtipi-store/spotify-release-list",
    workflow: ".github/workflows/docker-publish.yml",
  },
  {
    id: "prunemate",
    upstream: "anoniemerd/PruneMate",
    image: "anoniemerd/prunemate",
    dockerHub: "anoniemerd/prunemate",
  },
];

const escapeRegExp = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const stripV = (v) => v.replace(/^v/i, "");

const semver = (v) =>
  stripV(v)
    .split(".")
    .map((n) => parseInt(n, 10) || 0);

const isNewer = (a, b) => {
  const [x1, y1, z1] = semver(a);
  const [x2, y2, z2] = semver(b);
  return x1 > x2 || (x1 === x2 && (y1 > y2 || (y1 === y2 && z1 > z2)));
};

const latestRelease = async (repo) => {
  const res = await fetch(`https://api.github.com/repos/${repo}/releases/latest`, {
    headers: { "User-Agent": "alterhell-store-updater" },
  });
  if (!res.ok) throw new Error(`GitHub API ${res.status} for ${repo}`);
  const data = await res.json();
  return data.tag_name;
};

const dockerHubTagExists = async (repo, tag) => {
  const res = await fetch(
    `https://hub.docker.com/v2/repositories/${repo}/tags/${encodeURIComponent(tag)}`,
    { headers: { "User-Agent": "alterhell-store-updater" } },
  );
  if (res.status === 404) return false;
  if (!res.ok) throw new Error(`Docker Hub API ${res.status} for ${repo}:${tag}`);
  return true;
};

const syncReadme = () => {
  const readmePath = "README.md";
  const readme = fs.readFileSync(readmePath, "utf-8");
  let next = readme;
  for (const app of APPS) {
    const config = JSON.parse(fs.readFileSync(`apps/${app.id}/config.json`, "utf-8"));
    const rowRe = new RegExp(
      `(\\|\\s*\\[[^\\]]+\\]\\(apps/${escapeRegExp(app.id)}\\)\\s*\\|[^|]+\\|)\\s*[^|]+?(\\s*\\|)`,
    );
    next = next.replace(rowRe, `$1 ${config.version}$2`);
  }
  if (next !== readme) {
    fs.writeFileSync(readmePath, next);
    return true;
  }
  return false;
};

let changed = false;

for (const app of APPS) {
  const tag = await latestRelease(app.upstream);
  const version = stripV(tag);

  const configPath = `apps/${app.id}/config.json`;
  const config = JSON.parse(fs.readFileSync(configPath, "utf-8"));

  if (!isNewer(version, config.version)) {
    console.log(`${app.id}: up to date (${config.version})`);
    continue;
  }

  if (app.dockerHub && !(await dockerHubTagExists(app.dockerHub, version))) {
    console.log(
      `${app.id}: upstream ${tag} released, waiting for Docker Hub tag ${version}`,
    );
    continue;
  }

  console.log(`${app.id}: ${config.version} -> ${version}`);

  config.version = version;
  config.tipi_version = (config.tipi_version ?? 0) + 1;
  config.updated_at = Date.now();
  fs.writeFileSync(configPath, `${JSON.stringify(config, null, 2)}\n`);

  const composePath = `apps/${app.id}/docker-compose.yml`;
  const compose = fs.readFileSync(composePath, "utf-8");
  const imageRe = new RegExp(`(${escapeRegExp(app.image)}:)[^\\s"]+`);
  if (!imageRe.test(compose)) {
    throw new Error(`Image ${app.image} not found in ${composePath}`);
  }
  fs.writeFileSync(composePath, compose.replace(imageRe, `$1${version}`));

  if (app.workflow) {
    const workflow = fs.readFileSync(app.workflow, "utf-8");
    fs.writeFileSync(
      app.workflow,
      workflow.replace(/(UPSTREAM_REF:\s*).*/u, `$1${tag}`),
    );
  }

  changed = true;
}

if (syncReadme()) {
  changed = true;
}

if (!changed) {
  console.log("nothing to update");
  process.exit(0);
}

execSync("git config user.name github-actions[bot]");
execSync("git config user.email 41898282+github-actions[bot]@users.noreply.github.com");
execSync("git add -A");
execSync(`git commit -m "chore: bump app versions to latest upstream releases"`);
execSync("git push");
console.log("pushed");
