import { mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { writeIndex } from "../src/core/index-store.js";
import { rankSkills } from "../src/core/rank.js";
import type { SkillEntry, SkillIndex } from "../src/types/index.js";

describe("rank contract", () => {
  it("forces pinned skills into the recommendation pool", () => {
    const { home, project } = makeWorkspace();
    writeFileSync(path.join(project, ".skill-compass.jsonc"), JSON.stringify({ pin: ["documentation-and-adrs"] }), "utf8");
    writeIndex(
      makeIndex([
        skill("debugging-and-error-recovery", "Debug build errors and failed tests"),
        skill("documentation-and-adrs", "Documentation and decision records"),
      ]),
      home,
    );

    const result = rankSkills({ task: "fix build error", projectDir: project, homeDir: home, top: 1 });

    expect(result.recommended.map((item) => item.name)).toEqual(["documentation-and-adrs"]);
    expect(result.recommended[0].reasons).toContain("pinned by config");
  });

  it("excludes banned skills before ranking", () => {
    const { home, project } = makeWorkspace();
    writeFileSync(path.join(project, ".skill-compass.jsonc"), JSON.stringify({ ban: ["debugging-and-error-recovery"] }), "utf8");
    writeIndex(
      makeIndex([
        skill("debugging-and-error-recovery", "Debug build errors and failed tests"),
        skill("browser-testing-with-devtools", "Browser testing and runtime verification"),
      ]),
      home,
    );

    const result = rankSkills({ task: "fix build error", projectDir: project, homeDir: home, top: 3 });

    expect(result.recommended.map((item) => item.name)).not.toContain("debugging-and-error-recovery");
    expect(result.skipped).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ name: "debugging-and-error-recovery", reason: "banned by config" }),
      ]),
    );
  });

  it("folds strong duplicates into skipped output", () => {
    const { home, project } = makeWorkspace();
    writeIndex(
      makeIndex([
        skill("debugging-and-error-recovery", "Debug build errors", "codex", "sha256:same"),
        skill("debugging-and-error-recovery", "Debug build errors", "plugin-cache", "sha256:same"),
      ]),
      home,
    );

    const result = rankSkills({ task: "fix build error", projectDir: project, homeDir: home, top: 3 });

    expect(result.recommended).toHaveLength(1);
    expect(result.skipped).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          reason: "strong duplicate",
          duplicateOf: "debugging-and-error-recovery",
          duplicateRule: "same contentHash",
        }),
      ]),
    );
  });

  it("skips unrelated skills below the relevance threshold", () => {
    const { home, project } = makeWorkspace();
    writeIndex(
      makeIndex([
        skill("debugging-and-error-recovery", "Debug build errors and failed tests"),
        skill("recipe-writing", "Plan dinner menus and grocery lists"),
      ]),
      home,
    );

    const result = rankSkills({ task: "fix build error", projectDir: project, homeDir: home, top: 3 });

    expect(result.recommended.map((item) => item.name)).toEqual(["debugging-and-error-recovery"]);
    expect(result.skipped).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ name: "recipe-writing", reason: "below relevance threshold" }),
      ]),
    );
  });

  it("keeps preferred skills even when they are below the relevance threshold", () => {
    const { home, project } = makeWorkspace();
    writeFileSync(path.join(project, ".skill-compass.jsonc"), JSON.stringify({ prefer: ["documentation-and-adrs"] }), "utf8");
    writeIndex(makeIndex([skill("documentation-and-adrs", "Documentation and decision records")]), home);

    const result = rankSkills({ task: "fix build error", projectDir: project, homeDir: home, top: 3 });

    expect(result.recommended.map((item) => item.name)).toEqual(["documentation-and-adrs"]);
    expect(result.skipped).not.toEqual(
      expect.arrayContaining([
        expect.objectContaining({ name: "documentation-and-adrs", reason: "below relevance threshold" }),
      ]),
    );
  });

  it("notices when an existing index has no skills", () => {
    const { home, project } = makeWorkspace();
    writeIndex(makeIndex([]), home);

    const result = rankSkills({ task: "fix build error", projectDir: project, homeDir: home, top: 3 });

    expect(result.recommended).toEqual([]);
    expect(result.notices).toContain("Index contains no skills. Run skill-compass scan or check skill roots.");
  });

  it("keeps rank JSON structure stable for scripts and agents", () => {
    const { home, project } = makeWorkspace();
    writeIndex(makeIndex([skill("debugging-and-error-recovery", "Debug build errors")]), home);

    const result = JSON.parse(JSON.stringify(rankSkills({ task: "fix build error", projectDir: project, homeDir: home })));

    expect(Object.keys(result).sort()).toEqual([
      "configSources",
      "detectedTags",
      "notices",
      "project",
      "recommended",
      "skipped",
      "task",
      "warnings",
    ]);
    expect(Object.keys(result.recommended[0]).sort()).toEqual([
      "breakdown",
      "description",
      "name",
      "path",
      "reasons",
      "score",
    ]);
    expect(Object.keys(result.recommended[0].breakdown).sort()).toEqual([
      "duplicate_penalty",
      "project_match",
      "recency_adjustment",
      "specificity",
      "task_match",
      "user_preference",
    ]);
  });
});

function makeWorkspace(): { home: string; project: string } {
  const temp = path.join(tmpdir(), `skill-compass-rank-contract-${Date.now()}-${Math.random().toString(16).slice(2)}`);
  const home = path.join(temp, "home");
  const project = path.join(temp, "project");
  mkdirSync(path.join(home, ".skill-compass"), { recursive: true });
  mkdirSync(project, { recursive: true });
  return { home, project };
}

function makeIndex(skills: SkillEntry[]): SkillIndex {
  return {
    version: 1,
    createdAt: "2026-06-18T12:00:00.000Z",
    updatedAt: "2026-06-18T12:00:00.000Z",
    roots: [{ path: "C:/skills", source: "codex" }],
    skills,
  };
}

function skill(
  name: string,
  description: string,
  source: SkillEntry["source"] = "codex",
  hash = `sha256:${source}-${name}`,
): SkillEntry {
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
