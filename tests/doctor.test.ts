import { mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { doctorConfig } from "../src/core/doctor.js";
import { writeIndex } from "../src/core/index-store.js";
import type { SkillIndex } from "../src/types/index.js";

describe("config doctor", () => {
  it("reports config, roots, index, skill count, and plugin cache state", () => {
    const temp = path.join(tmpdir(), `skill-compass-doctor-${Date.now()}`);
    const home = path.join(temp, "home");
    const root = path.join(temp, "skills");
    const project = path.join(temp, "project");
    mkdirSync(path.join(home, ".skill-compass"), { recursive: true });
    mkdirSync(root, { recursive: true });
    mkdirSync(project, { recursive: true });
    writeFileSync(
      path.join(home, ".skill-compass", "config.jsonc"),
      JSON.stringify({ skillRoots: [root] }),
      "utf8",
    );
    writeIndex(makeIndex(root), home);

    const result = doctorConfig({ homeDir: home, projectDir: project, maxIndexAgeDays: 30_000 });

    expect(result.status).toBe("warning");
    expect(result.configChecks[0]).toMatchObject({ status: "ok", message: "parseable" });
    expect(result.configChecks[1]).toMatchObject({ status: "ok", message: "not found (optional)" });
    expect(result.rootChecks).toEqual(
      expect.arrayContaining([expect.objectContaining({ status: "ok", exists: true, path: root })]),
    );
    expect(result.index).toMatchObject({ exists: true, status: "ok", skillCount: 1, rootCount: 1 });
    expect(result.pluginCache).toMatchObject({ status: "ok" });
    expect(result.pluginCache.message).toContain("not enabled");
  });

  it("reports invalid JSONC config without throwing", () => {
    const temp = path.join(tmpdir(), `skill-compass-doctor-invalid-${Date.now()}`);
    const home = path.join(temp, "home");
    const project = path.join(temp, "project");
    mkdirSync(path.join(home, ".skill-compass"), { recursive: true });
    mkdirSync(project, { recursive: true });
    writeFileSync(path.join(home, ".skill-compass", "config.jsonc"), "{ invalid", "utf8");

    const result = doctorConfig({ homeDir: home, projectDir: project });

    expect(result.status).toBe("error");
    expect(result.configChecks[0]).toMatchObject({ status: "error" });
    expect(result.notices[0]).toContain("Fix invalid config");
  });
});

function makeIndex(root: string): SkillIndex {
  return {
    version: 1,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    roots: [{ path: root, source: "configured" }],
    skills: [
      {
        name: "debugging-and-error-recovery",
        description: "Debug errors",
        path: path.join(root, "debugging-and-error-recovery", "SKILL.md"),
        root,
        source: "configured",
        mtimeMs: 0,
        contentHash: "sha256:debug",
        frontmatter: { name: "debugging-and-error-recovery", description: "Debug errors" },
      },
    ],
  };
}
