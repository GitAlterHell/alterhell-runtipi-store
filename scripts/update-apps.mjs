#!/usr/bin/env node
/**
 * Checks upstream projects for new releases and bumps the app definition
 * (config.json version / tipi_version / updated_at, docker-compose.yml image
 * tag and the UPSTREAM_REF pin in the docker-publish workflow). Commits and
 * pushes when something changed. The push then triggers tests and the image
 * build automatically.
 */
import { execSync } from "node:child_process";
import fs from "node:fs";

const APPS = [
  {
    id: "spotify-release-list",
    upstream: "jakubito/spotify-release-list",
    workflow: ".github/workflows/docker-publish.yml",
  },
];

const semver = (v) =>
  v
    .replace(/^v/, "")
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

let changed = false;

for (const app of APPS) {
  const tag = await latestRelease(app.upstream);
  const version = tag.replace(/^v/, "");

  const configPath = `apps/${app.id}/config.json`;
  const config = JSON.parse(fs.readFileSync(configPath, "utf-8"));

  if (!isNewer(version, config.version)) {
    console.log(`${app.id}: up to date (${config.version})`);
    continue;
  }

  console.log(`${app.id}: ${config.version} -> ${version}`);

  config.version = version;
  config.tipi_version = (config.tipi_version ?? 0) + 1;
  config.updated_at = Date.now();
  fs.writeFileSync(configPath, `${JSON.stringify(config, null, 2)}\n`);

  const composePath = `apps/${app.id}/docker-compose.yml`;
  const compose = fs.readFileSync(composePath, "utf-8");
  fs.writeFileSync(
    composePath,
    compose.replace(/(spotify-release-list:)[0-9][^\s"]*/, `$1${version}`),
  );

  const workflow = fs.readFileSync(app.workflow, "utf-8");
  fs.writeFileSync(
    app.workflow,
    workflow.replace(/(UPSTREAM_REF:\s*).*/u, `$1${tag}`),
  );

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
