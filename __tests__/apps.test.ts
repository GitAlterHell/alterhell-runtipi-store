import { expect, test, describe } from "bun:test";
import fs from "node:fs";
import path from "node:path";
import yaml from "js-yaml";

type FormField = {
  type: string;
  required?: boolean;
  env_variable: string;
};

type AppConfig = {
  id: string;
  name: string;
  port: number;
  available: boolean;
  version: string;
  tipi_version: number;
  categories: string[];
  description: string;
  short_desc: string;
  author: string;
  source: string;
  supported_architectures: string[];
  created_at: number;
  updated_at: number;
  form_fields?: FormField[];
};

const appsDir = path.join(process.cwd(), "apps");

const getApps = (): AppConfig[] => {
  return fs
    .readdirSync(appsDir)
    .filter((dir) => fs.statSync(path.join(appsDir, dir)).isDirectory())
    .map((dir) => {
      const raw = fs.readFileSync(path.join(appsDir, dir, "config.json"), "utf-8");
      return { ...(JSON.parse(raw) as AppConfig), id: dir };
    });
};

const getCompose = (app: string): Record<string, unknown> => {
  const raw = fs.readFileSync(path.join(appsDir, app, "docker-compose.yml"), "utf-8");
  return yaml.load(raw) as Record<string, unknown>;
};

describe("app store", () => {
  const apps = getApps();

  test("contains at least one app", () => {
    expect(apps.length).toBeGreaterThan(0);
  });

  for (const app of apps) {
    describe(`app: ${app.id}`, () => {
      const REQUIRED_FILES = [
        "config.json",
        "docker-compose.yml",
        "metadata/description.md",
        "metadata/logo.jpg",
      ];

      for (const file of REQUIRED_FILES) {
        test(`has ${file}`, () => {
          expect(fs.existsSync(path.join(appsDir, app.id, file))).toBe(true);
        });
      }

      test("config.json has required fields", () => {
        for (const field of [
          "id",
          "name",
          "port",
          "version",
          "categories",
          "description",
          "short_desc",
          "author",
          "source",
          "supported_architectures",
          "created_at",
          "updated_at",
        ] as const) {
          expect(app[field as keyof AppConfig], `missing field: ${field}`).toBeDefined();
        }
        expect(typeof app.port).toBe("number");
        expect(app.available).toBe(true);
        expect(app.categories.length).toBeGreaterThan(0);
      });

      test("compose file parses and uses x-runtipi schema 2", () => {
        const compose = getCompose(app.id) as { "x-runtipi"?: { schema_version?: number } };
        expect(compose["x-runtipi"]?.schema_version).toBe(2);
      });

      test("compose has a main service matching app id", () => {
        const compose = getCompose(app.id) as {
          services: Record<string, { image?: string; "x-runtipi"?: { is_main?: boolean; internal_port?: number } }>;
        };
        const service = compose.services[app.id];
        expect(service).toBeDefined();
        expect(service["x-runtipi"]?.is_main).toBe(true);
        expect(typeof service["x-runtipi"]?.internal_port).toBe("number");
        expect(service.image).toBeDefined();
      });

      test("compose image tag matches config version", () => {
        const compose = getCompose(app.id) as { services: Record<string, { image: string }> };
        expect(compose.services[app.id].image).toContain(app.version);
      });

      test("all compose services use pinned image tags", () => {
        const compose = getCompose(app.id) as { services: Record<string, { image: string }> };
        for (const [name, service] of Object.entries(compose.services)) {
          const tag = service.image.split("/").pop()?.split(":")[1];
          expect(tag, `${name} must have an explicit tag`).toBeDefined();
          expect(tag, `${name} must not use :latest`).not.toBe("latest");
        }
      });

      test("one-shot dependency services disable restart", () => {
        const compose = getCompose(app.id) as {
          services: Record<
            string,
            { restart?: string; depends_on?: Record<string, { condition?: string }> | string[] }
          >;
        };
        for (const [name, service] of Object.entries(compose.services)) {
          const isOneShot = Object.values(compose.services).some(
            (s) => !Array.isArray(s.depends_on) && s.depends_on?.[name]?.condition === "service_completed_successfully",
          );
          if (isOneShot) {
            expect(service.restart, `${name} must set restart: "no" (Runtipi defaults to unless-stopped)`).toBe("no");
          }
        }
      });

      test("form field env variables are unique", () => {
        const envVars = (app.form_fields ?? []).map((f) => f.env_variable);
        expect(new Set(envVars).size).toBe(envVars.length);
      });
    });
  }
});
