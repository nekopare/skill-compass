import { describe, expect, it } from "vitest";
import { normalizeSkillName, normalizeText, tokenize } from "../src/core/text.js";

describe("text helpers", () => {
  it("normalizes skill names for deterministic matching", () => {
    expect(normalizeSkillName("Browser Testing With DevTools")).toBe("browser-testing-with-devtools");
    expect(normalizeSkillName(" design_taste/frontend ")).toBe("design-taste-frontend");
  });

  it("normalizes mixed English and Chinese task text", () => {
    expect(normalizeText("修复 React/Vite 构建错误!!")).toBe("修复 react vite 构建错误");
  });

  it("tokenizes unique useful terms", () => {
    expect(tokenize("React react Vite build")).toEqual(["react", "vite", "build"]);
  });
});
