import { describe, expect, it } from "vitest";
import { applyDuplicateHandling } from "../src/core/duplicate.js";
import type { ScoredSkill, SkillEntry } from "../src/types/index.js";

describe("duplicate handling", () => {
  it("collapses strong duplicates by content hash", () => {
    const result = applyDuplicateHandling([
      scored(makeSkill("debugging-and-error-recovery", "C:/a/SKILL.md", "sha256:same"), 80),
      scored(makeSkill("debugging-and-error-recovery", "C:/b/SKILL.md", "sha256:same"), 70),
    ]);

    expect(result.skills).toHaveLength(1);
    expect(result.skipped[0]).toMatchObject({
      reason: "strong duplicate",
      duplicateRule: "same contentHash",
    });
  });

  it("collapses strong duplicates by normalized name", () => {
    const result = applyDuplicateHandling([
      scored(makeSkill("debugging-and-error-recovery", "C:/a/SKILL.md", "sha256:a", "Debug errors"), 80),
      scored(makeSkill("Debugging And Error Recovery", "C:/b/SKILL.md", "sha256:b", "Different wording"), 70),
    ]);

    expect(result.skills).toHaveLength(1);
    expect(result.skipped[0]).toMatchObject({
      reason: "strong duplicate",
      duplicateRule: "same normalized name",
    });
  });

  it("warns for weak duplicates without removing them", () => {
    const result = applyDuplicateHandling([
      scored(makeSkill("browser-qa", "C:/a/SKILL.md", "sha256:a", "Browser QA and screenshot verification"), 70),
      scored(makeSkill("browser-testing-with-devtools", "C:/b/SKILL.md", "sha256:b", "Browser testing and DevTools screenshot verification"), 65),
    ]);

    expect(result.skills).toHaveLength(2);
    expect(result.warnings[0].type).toBe("weak-duplicate");
  });
});

function scored(skill: SkillEntry, score: number): ScoredSkill {
  return {
    skill,
    score,
    breakdown: {
      task_match: score,
      project_match: 0,
      user_preference: 0,
      specificity: 0,
      duplicate_penalty: 0,
      recency_adjustment: 0,
    },
    reasons: [],
    warnings: [],
  };
}

function makeSkill(name: string, filePath: string, hash: string, description = "Debug errors"): SkillEntry {
  return {
    name,
    description,
    path: filePath,
    root: "C:/skills",
    source: "codex",
    mtimeMs: 0,
    contentHash: hash,
    frontmatter: { name, description },
  };
}
