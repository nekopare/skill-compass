import { describe, expect, it } from "vitest";
import { scoreSkill } from "../src/core/scoring.js";
import type { SkillCompassConfig, SkillEntry } from "../src/types/index.js";

const baseConfig: SkillCompassConfig = {
  skillRoots: [],
  optionalSkillRoots: [],
  pin: [],
  prefer: [],
  ban: [],
  tags: [],
  defaultTaskHints: [],
};

describe("scoring", () => {
  it("scores task, project, and user preference as separate explainable parts", () => {
    const skill = makeSkill("debugging-and-error-recovery", "Debug errors and recover from failed builds");
    const scored = scoreSkill(skill, "修复 React/Vite 构建错误", ["react", "vite", "typescript"], {
      ...baseConfig,
      prefer: ["debugging-and-error-recovery"],
    });

    expect(scored.breakdown.task_match).toBeGreaterThan(0);
    expect(scored.breakdown.user_preference).toBe(15);
    expect(scored.reasons.join(" ")).toContain("preferred by config");
  });
});

function makeSkill(name: string, description: string): SkillEntry {
  return {
    name,
    description,
    path: `C:/skills/${name}/SKILL.md`,
    root: "C:/skills",
    source: "codex",
    mtimeMs: 0,
    contentHash: `sha256:${name}`,
    frontmatter: { name, description },
  };
}
