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
});
