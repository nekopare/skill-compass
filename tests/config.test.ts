import { mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { expandHome, loadConfig } from "../src/core/config.js";

describe("config loading", () => {
  it("expands home paths for Windows and POSIX style inputs", () => {
    expect(expandHome("~/skills", "C:\\Users\\alice")).toBe(path.join("C:\\Users\\alice", "skills"));
    expect(expandHome("~\\skills", "C:\\Users\\alice")).toBe(path.join("C:\\Users\\alice", "skills"));
    expect(expandHome("~/skills", "/home/alice")).toBe(path.join("/home/alice", "skills"));
    expect(expandHome("/tmp/skills", "/home/alice")).toBe("/tmp/skills");
  });

  it("merges defaults, global JSONC, and project config", () => {
    const temp = path.join(tmpdir(), `skill-compass-config-${Date.now()}`);
    const home = path.join(temp, "home");
    const project = path.join(temp, "project");
    mkdirSync(path.join(home, ".skill-compass"), { recursive: true });
    mkdirSync(project, { recursive: true });

    writeFileSync(
      path.join(home, ".skill-compass", "config.jsonc"),
      `{
        // comments are allowed
        "skillRoots": ["~/custom-skills"],
        "global": {
          "prefer": ["debugging-and-error-recovery"]
        },
        "ban": ["old-skill"]
      }`,
      "utf8",
    );
    writeFileSync(
      path.join(project, ".skill-compass.jsonc"),
      `{
        "tags": ["react", "vite"],
        "pin": ["design-taste-frontend"],
        "prefer": ["browser-testing-with-devtools"]
      }`,
      "utf8",
    );

    const loaded = loadConfig({ homeDir: home, projectDir: project });

    expect(loaded.sources).toEqual([
      path.join(home, ".skill-compass", "config.jsonc"),
      path.join(project, ".skill-compass.jsonc"),
    ]);
    expect(loaded.config.skillRoots).toContain(path.join(home, ".codex", "skills"));
    expect(loaded.config.skillRoots).toContain(path.join(home, "custom-skills"));
    expect(loaded.config.prefer).toEqual([
      "debugging-and-error-recovery",
      "browser-testing-with-devtools",
    ]);
    expect(loaded.config.ban).toContain("old-skill");
    expect(loaded.config.pin).toContain("design-taste-frontend");
    expect(loaded.config.tags).toEqual(["react", "vite"]);
  });
});
