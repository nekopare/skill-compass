import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const root = process.cwd();

describe("published artifacts", () => {
  it("includes a companion skill for agent integration", () => {
    const skillPath = path.join(root, "examples", "companion-skill", "SKILL.md");
    const content = readFileSync(skillPath, "utf8");

    expect(existsSync(skillPath)).toBe(true);
    expect(content).toContain("skill-compass rank --task");
    expect(content).toContain("--json");
    expect(content).toContain("Do not automatically edit `AGENTS.md`");
    expect(content).toContain("Do not put every installed skill into context");
  });
});
