import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { indexPath, writeIndex } from "../src/core/index-store.js";
import { parseFrontmatter, scanSkills } from "../src/core/scan.js";

describe("scan", () => {
  it("parses simple frontmatter", () => {
    expect(parseFrontmatter("---\nname: browser-qa\ndescription: Browser QA\n---\nBody")).toEqual({
      name: "browser-qa",
      description: "Browser QA",
    });
  });

  it("parses inline YAML array frontmatter for tags and keywords", () => {
    expect(
      parseFrontmatter("---\nname: custom-ui\ntags: [frontend, ui]\nkeywords: [polish, quality]\ndescription: Custom UI\n---\nBody"),
    ).toMatchObject({
      name: "custom-ui",
      tags: ["frontend", "ui"],
      keywords: ["polish", "quality"],
      description: "Custom UI",
    });
  });

  it("parses block YAML array frontmatter for tags and keywords", () => {
    expect(
      parseFrontmatter("---\nname: custom-ui\ntags:\n  - frontend\n  - ui\nkeywords:\n  - polish\n  - quality\n---\nBody"),
    ).toMatchObject({
      name: "custom-ui",
      tags: ["frontend", "ui"],
      keywords: ["polish", "quality"],
    });
  });

  it("returns empty arrays for malformed tags and keywords", () => {
    expect(parseFrontmatter("---\nname: custom-ui\ntags: frontend\nkeywords: [quality\n---\nBody")).toMatchObject({
      tags: [],
      keywords: [],
    });
  });

  it("scans SKILL.md files and writes an index", () => {
    const temp = path.join(tmpdir(), `skill-compass-scan-${Date.now()}`);
    const root = path.join(temp, "skills");
    const skillDir = path.join(root, "debugging-and-error-recovery");
    mkdirSync(skillDir, { recursive: true });
    writeFileSync(
      path.join(skillDir, "SKILL.md"),
      "---\nname: debugging-and-error-recovery\ndescription: Debug errors and recover safely\n---\n# Body\n",
      "utf8",
    );

    const result = scanSkills({
      homeDir: temp,
      roots: [root],
      now: new Date("2026-06-18T12:00:00.000Z"),
    });
    const writtenPath = writeIndex(result.index, temp);
    const written = JSON.parse(readFileSync(writtenPath, "utf8"));

    expect(writtenPath).toBe(indexPath(temp));
    expect(result.index.skills).toHaveLength(1);
    expect(result.index.skills[0]).toMatchObject({
      name: "debugging-and-error-recovery",
      description: "Debug errors and recover safely",
      tags: [],
      keywords: [],
      root,
      source: "configured",
    });
    expect(result.index.skills[0].contentHash).toMatch(/^sha256:/);
    expect(written.skills[0].name).toBe("debugging-and-error-recovery");
  });
});
