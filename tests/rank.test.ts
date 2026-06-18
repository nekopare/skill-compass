import { mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { writeIndex } from "../src/core/index-store.js";
import { rankSkills } from "../src/core/rank.js";
import type { SkillEntry, SkillIndex } from "../src/types/index.js";

describe("rank", () => {
  it("recommends relevant skills and explains ban/prefer/duplicates", () => {
    const temp = path.join(tmpdir(), `skill-compass-rank-${Date.now()}`);
    const home = path.join(temp, "home");
    const project = path.join(temp, "project");
    mkdirSync(path.join(home, ".skill-compass"), { recursive: true });
    mkdirSync(project, { recursive: true });
    writeFileSync(
      path.join(project, "package.json"),
      JSON.stringify({
        dependencies: { react: "^18.0.0" },
        devDependencies: { vite: "^5.0.0", typescript: "^5.0.0" },
      }),
      "utf8",
    );
    writeFileSync(
      path.join(project, ".skill-compass.jsonc"),
      `{
        "prefer": ["debugging-and-error-recovery"],
        "ban": ["outdated-react-skill"]
      }`,
      "utf8",
    );

    writeIndex(makeIndex([
      makeSkill("debugging-and-error-recovery", "Debug errors and recover from failed builds", "sha256:a"),
      makeSkill("browser-testing-with-devtools", "Browser DevTools testing and screenshot verification", "sha256:b"),
      makeSkill("outdated-react-skill", "Old React helper", "sha256:c"),
      makeSkill("debugging-and-error-recovery", "Debug errors and recover from failed builds", "sha256:a", "plugin-cache"),
    ]), home);

    const result = rankSkills({
      task: "修复 React/Vite 构建错误",
      projectDir: project,
      homeDir: home,
      top: 3,
    });

    expect(result.detectedTags).toEqual(["node", "react", "typescript", "vite"]);
    expect(result.recommended.map((skill) => skill.name)).toContain("debugging-and-error-recovery");
    expect(result.skipped).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ name: "outdated-react-skill", reason: "banned by config" }),
        expect.objectContaining({ reason: "strong duplicate", duplicateOf: "debugging-and-error-recovery" }),
      ]),
    );
    expect(JSON.parse(JSON.stringify(result)).recommended[0].breakdown).toBeDefined();
  });
});

function makeIndex(skills: SkillEntry[]): SkillIndex {
  return {
    version: 1,
    createdAt: "2026-06-18T12:00:00.000Z",
    updatedAt: "2026-06-18T12:00:00.000Z",
    roots: [{ path: "C:/skills", source: "codex" }],
    skills,
  };
}

function makeSkill(name: string, description: string, hash: string, source: SkillEntry["source"] = "codex"): SkillEntry {
  return {
    name,
    description,
    path: `C:/skills/${source}/${name}/SKILL.md`,
    root: `C:/skills/${source}`,
    source,
    mtimeMs: 0,
    contentHash: hash,
    frontmatter: { name, description },
  };
}
