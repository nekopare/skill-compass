import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { initConfig } from "../src/core/config-init.js";

describe("config init", () => {
  it("creates a global config without writing to the real home directory", () => {
    const home = path.join(tmpdir(), `skill-compass-init-home-${Date.now()}`);
    const result = initConfig({ scope: "global", homeDir: home });

    expect(result.created).toBe(true);
    expect(result.path).toBe(path.join(home, ".skill-compass", "config.jsonc"));
    expect(readFileSync(result.path, "utf8")).toContain("~/.codex/skills");
  });

  it("creates a project config and refuses to overwrite without force", () => {
    const project = path.join(tmpdir(), `skill-compass-init-project-${Date.now()}`);
    mkdirSync(project, { recursive: true });

    const first = initConfig({ scope: "project", projectDir: project });
    const second = initConfig({ scope: "project", projectDir: project });

    expect(first.created).toBe(true);
    expect(second.created).toBe(false);
    expect(second.message).toContain("already exists");
  });

  it("overwrites an existing config when force is enabled", () => {
    const project = path.join(tmpdir(), `skill-compass-init-force-${Date.now()}`);
    mkdirSync(project, { recursive: true });
    const configPath = path.join(project, ".skill-compass.jsonc");
    writeFileSync(configPath, "{ \"ban\": [\"old\"] }", "utf8");

    const result = initConfig({ scope: "project", projectDir: project, force: true });

    expect(result.created).toBe(true);
    expect(existsSync(configPath)).toBe(true);
    expect(readFileSync(configPath, "utf8")).not.toContain("\"old\"");
  });
});
