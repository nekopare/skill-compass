import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const root = process.cwd();
const schemaFiles = ["rank-result.schema.json", "config.schema.json", "doctor-result.schema.json"];

interface EvalFixture {
  name: string;
  task: string;
  project: string;
  top: number;
  expectedAny: string[];
  mustNotInclude: string[];
}

describe("published artifacts", () => {
  it("includes a companion skill for agent integration", () => {
    const skillPath = path.join(root, "examples", "companion-skill", "SKILL.md");
    const content = readFileSync(skillPath, "utf8");

    expect(existsSync(skillPath)).toBe(true);
    expect(content).toContain("skill-compass rank --task");
    expect(content).toContain("--json");
    expect(content).toContain("Do not automatically edit `AGENTS.md`");
    expect(content).toContain("Do not put every installed skill into context");
  });

  it("includes valid JSON Schemas for machine-readable contracts", () => {
    for (const schemaFile of schemaFiles) {
      const schemaPath = path.join(root, "schemas", schemaFile);
      const parsed = JSON.parse(readFileSync(schemaPath, "utf8")) as { $schema?: string; title?: string };

      expect(existsSync(schemaPath)).toBe(true);
      expect(parsed.$schema).toBe("https://json-schema.org/draft/2020-12/schema");
      expect(parsed.title).toContain("Skill Compass");
    }
  });

  it("publishes schema files in the npm package", () => {
    const packageJson = JSON.parse(readFileSync(path.join(root, "package.json"), "utf8")) as { files?: string[] };

    expect(packageJson.files).toContain("schemas");
  });

  it("includes parseable eval fixtures with existing project paths", () => {
    const fixturePath = path.join(root, "examples", "eval-fixtures", "tasks.json");
    const fixtures = JSON.parse(readFileSync(fixturePath, "utf8")) as EvalFixture[];

    expect(fixtures.length).toBeGreaterThanOrEqual(3);
    for (const fixture of fixtures) {
      expect(fixture.name).toBeTruthy();
      expect(fixture.task).toBeTruthy();
      expect(fixture.top).toBeGreaterThan(0);
      expect(fixture.expectedAny.length).toBeGreaterThan(0);
      expect(Array.isArray(fixture.mustNotInclude)).toBe(true);
      expect(existsSync(path.join(root, fixture.project))).toBe(true);
    }
  });
});
