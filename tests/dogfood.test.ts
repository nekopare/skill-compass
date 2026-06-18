import { mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { writeIndex } from "../src/core/index-store.js";
import { rankSkills } from "../src/core/rank.js";
import type { SkillEntry, SkillIndex } from "../src/types/index.js";

describe("dogfood scenarios", () => {
  it("recommends reasonable top skills for common Codex tasks", () => {
    const temp = path.join(tmpdir(), `skill-compass-dogfood-${Date.now()}`);
    const home = path.join(temp, "home");
    const project = path.join(temp, "react-vite");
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
        "tags": ["high-quality-ui"],
        "ban": ["outdated-react-skill"]
      }`,
      "utf8",
    );
    writeIndex(makeIndex(makeDogfoodSkills()), home);

    const scenarios = [
      {
        task: "做一个高端前端设计，去 AI 味，提升产品 UI 质量",
        expectedAny: ["design-taste-frontend", "frontend-ui-engineering", "ui-ux-pro-max"],
      },
      {
        task: "修复 React/Vite 构建错误",
        expectedAny: ["debugging-and-error-recovery", "browser-testing-with-devtools"],
      },
      {
        task: "做代码 review，检查质量和风险",
        expectedAny: ["code-review-and-quality"],
      },
      {
        task: "调试报错和失败测试",
        expectedAny: ["debugging-and-error-recovery", "test-driven-development"],
      },
      {
        task: "写需求规格和实现计划",
        expectedAny: ["spec-driven-development", "planning-and-task-breakdown"],
      },
      {
        task: "改写 README 和项目文档",
        expectedAny: ["documentation-and-adrs"],
      },
      {
        task: "安全加固，检查输入验证和依赖风险",
        expectedAny: ["security-and-hardening"],
      },
      {
        task: "做浏览器 E2E 和截图验证",
        expectedAny: ["browser-testing-with-devtools", "browser-qa"],
      },
      {
        task: "设计后端 API 和模块接口契约",
        expectedAny: ["api-and-interface-design"],
      },
      {
        task: "处理部署和 CI/CD 问题",
        expectedAny: ["ci-cd-and-automation"],
      },
    ];

    for (const scenario of scenarios) {
      const result = rankSkills({
        task: scenario.task,
        projectDir: project,
        homeDir: home,
        top: 3,
      });
      const names = result.recommended.map((skill) => skill.name);
      expect(names.some((name) => scenario.expectedAny.includes(name)), scenario.task).toBe(true);
      expect(names).not.toContain("outdated-react-skill");
    }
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

function makeDogfoodSkills(): SkillEntry[] {
  return [
    skill("frontend-ui-engineering", "Frontend UI, components, responsive design, and accessibility"),
    skill("design-taste-frontend", "Polished frontend design taste, less AI-looking UI, high-end product quality"),
    skill("ui-ux-pro-max", "Premium UI UX product design and visual quality"),
    skill("debugging-and-error-recovery", "Debugging errors, failed tests, build failures, and recovery workflows"),
    skill("browser-testing-with-devtools", "Browser DevTools runtime testing, screenshots, E2E verification"),
    skill("browser-qa", "Browser QA, visual screenshot checks, and frontend verification"),
    skill("code-review-and-quality", "Code review, quality gate, risks, regressions, and missing tests"),
    skill("test-driven-development", "Test-driven development and failing test reproduction"),
    skill("spec-driven-development", "Write requirements, specifications, boundaries, and success criteria"),
    skill("planning-and-task-breakdown", "Break specs into implementation plans, tasks, and verification checkpoints"),
    skill("documentation-and-adrs", "Documentation, README updates, and architecture decision records"),
    skill("security-and-hardening", "Security hardening, input validation, auth, dependencies, and risk checks"),
    skill("api-and-interface-design", "API design, module boundaries, and interface contracts"),
    skill("ci-cd-and-automation", "CI/CD automation, deployment pipelines, build and release workflows"),
    skill("performance-optimization", "Measure and optimize performance, bundle size, and latency"),
    skill("outdated-react-skill", "Old React helper that should be banned"),
    skill("debugging-and-error-recovery", "Debugging errors, failed tests, build failures, and recovery workflows", "plugin-cache", "sha256:debug-duplicate"),
  ];
}

function skill(
  name: string,
  description: string,
  source: SkillEntry["source"] = "codex",
  hash = `sha256:${name}`,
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
