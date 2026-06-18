import { mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { detectProject } from "../src/core/project-detect.js";

describe("project detection", () => {
  it("detects React, Vite, and TypeScript projects", () => {
    const project = path.join(tmpdir(), `skill-compass-project-${Date.now()}`);
    mkdirSync(project, { recursive: true });
    writeFileSync(
      path.join(project, "package.json"),
      JSON.stringify({
        dependencies: { react: "^18.0.0" },
        devDependencies: { vite: "^5.0.0", typescript: "^5.0.0" },
      }),
      "utf8",
    );

    expect(detectProject(project, ["high-quality-ui"]).detectedTags).toEqual([
      "high-quality-ui",
      "node",
      "react",
      "typescript",
      "vite",
    ]);
  });

  it("detects Python, Go, and Rust project manifests", () => {
    const base = path.join(tmpdir(), `skill-compass-polyglot-${Date.now()}`);
    const python = path.join(base, "python");
    const go = path.join(base, "go");
    const rust = path.join(base, "rust");
    mkdirSync(python, { recursive: true });
    mkdirSync(go, { recursive: true });
    mkdirSync(rust, { recursive: true });
    writeFileSync(path.join(python, "pyproject.toml"), "[project]\nname = \"demo\"\n", "utf8");
    writeFileSync(path.join(go, "go.mod"), "module example.com/demo\n", "utf8");
    writeFileSync(path.join(rust, "Cargo.toml"), "[package]\nname = \"demo\"\n", "utf8");

    expect(detectProject(python).detectedTags).toEqual(["python"]);
    expect(detectProject(go).detectedTags).toEqual(["go"]);
    expect(detectProject(rust).detectedTags).toEqual(["rust"]);
  });
});
