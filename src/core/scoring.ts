import type { ScoredSkill, SkillCompassConfig, SkillEntry } from "../types/index.js";
import { normalizeSkillName, normalizeText, tokenize } from "./text.js";

const TASK_SYNONYMS: Record<string, string[]> = {
  frontend: ["frontend", "ui", "前端", "组件", "响应式", "可访问性", "美观", "高端", "设计", "去 ai", "ai 味"],
  design: ["design", "ui", "ux", "美观", "高端", "设计", "去 ai", "ai 味", "视觉"],
  quality: ["quality", "polish", "polished", "产品", "质量", "精致"],
  debug: ["debug", "error", "bug", "fix", "build", "failed", "failure", "修复", "报错", "错误", "失败", "调试", "构建"],
  review: ["review", "审查", "代码 review"],
  spec: ["spec", "plan", "requirements", "规格", "计划", "需求"],
  docs: ["docs", "documentation", "readme", "文档"],
  security: ["security", "hardening", "安全", "加固"],
  browser: ["browser", "e2e", "screenshot", "devtools", "playwright", "浏览器", "截图"],
  api: ["api", "interface", "backend", "接口", "后端"],
  ci: ["ci", "cd", "deploy", "deployment", "发布", "部署"],
  performance: ["performance", "perf", "性能", "优化"],
  test: ["test", "testing", "测试"],
};

const SKILL_TAGS: Record<string, string[]> = {
  "frontend-ui-engineering": ["frontend", "ui", "accessibility", "react"],
  "design-taste-frontend": ["frontend", "ui", "design", "taste"],
  "ui-ux-pro-max": ["frontend", "ui", "design", "quality"],
  "browser-testing-with-devtools": ["browser", "debug", "frontend", "test"],
  "browser-qa": ["browser", "frontend", "test"],
  "debugging-and-error-recovery": ["debug", "test"],
  "code-review-and-quality": ["review", "quality"],
  "security-and-hardening": ["security"],
  "spec-driven-development": ["spec", "requirements"],
  "planning-and-task-breakdown": ["spec", "plan"],
  "documentation-and-adrs": ["docs", "architecture"],
  "api-and-interface-design": ["api", "interface"],
  "ci-cd-and-automation": ["ci", "deploy"],
  "performance-optimization": ["performance"],
  "test-driven-development": ["test", "quality"],
};

export function scoreSkill(
  skill: SkillEntry,
  task: string,
  projectTags: string[],
  config: SkillCompassConfig,
): ScoredSkill {
  const normalizedName = normalizeSkillName(skill.name);
  const searchable = normalizeText(`${skill.name} ${skill.description} ${skill.path}`);
  const taskText = normalizeText(`${task} ${config.defaultTaskHints.join(" ")}`);
  const taskTags = inferTaskTags(taskText);
  const explicitTags = normalizeSkillTags(skill.tags ?? []);
  const explicitKeywords = normalizeSkillTags(skill.keywords ?? []);
  const fallbackSkillTags = explicitTags.length ? [] : (SKILL_TAGS[normalizedName] ?? []);
  const curatedSkillTags = new Set([...explicitTags, ...explicitKeywords, ...fallbackSkillTags, ...tokenize(skill.name)]);
  const searchableSkillTags = new Set([...curatedSkillTags, ...tokenize(skill.description)]);
  const reasons: string[] = [];

  const directTaskMatches = tokenize(taskText).filter((token) => token !== "ai" && searchable.includes(token));
  const canonicalTagMatches = taskTags.filter((tag) => curatedSkillTags.has(tag));
  const textTagMatches = taskTags.filter((tag) => !curatedSkillTags.has(tag) && searchable.includes(tag));
  const taskMatch = clamp(
    directTaskMatches.length * 3 + canonicalTagMatches.length * 28 + textTagMatches.length * 3,
    0,
    40,
  );
  if (taskMatch > 0) {
    reasons.push(`matches task keywords: ${[...new Set([...directTaskMatches, ...canonicalTagMatches, ...textTagMatches])].slice(0, 6).join(", ")}`);
  }

  const matchingProjectTags = projectTags.filter((tag) => searchableSkillTags.has(tag) || searchable.includes(tag));
  const projectMatch = clamp(matchingProjectTags.length * 5, 0, 20);
  if (projectMatch > 0) reasons.push(`matches project tags: ${matchingProjectTags.join(", ")}`);

  let userPreference = 0;
  if (matchesConfiguredSkill(skill, config.pin)) {
    userPreference += 25;
    reasons.push("pinned by config");
  } else if (matchesConfiguredSkill(skill, config.prefer)) {
    userPreference += 15;
    reasons.push("preferred by config");
  }

  const specificity = calculateSpecificity(skill, searchableSkillTags);
  const recencyAdjustment = 0;
  const breakdown = {
    task_match: taskMatch,
    project_match: projectMatch,
    user_preference: clamp(userPreference, 0, 25),
    specificity,
    duplicate_penalty: 0,
    recency_adjustment: recencyAdjustment,
  };

  const score = Object.values(breakdown).reduce((sum, value) => sum + value, 0);
  return {
    skill,
    score,
    breakdown,
    reasons: reasons.length ? reasons : ["no strong rule match; ranked by baseline specificity"],
    warnings: [],
  };
}

export function isBanned(skill: SkillEntry, config: SkillCompassConfig): boolean {
  return matchesConfiguredSkill(skill, config.ban);
}

export function matchesConfiguredSkill(skill: SkillEntry, configured: string[]): boolean {
  const normalizedName = normalizeSkillName(skill.name);
  const normalizedPath = skill.path.replace(/\\/g, "/").toLowerCase();
  return configured.some((value) => {
    const normalizedValue = normalizeSkillName(value);
    return normalizedName === normalizedValue || normalizedPath.includes(value.replace(/\\/g, "/").toLowerCase());
  });
}

function inferTaskTags(taskText: string): string[] {
  const tags = Object.entries(TASK_SYNONYMS)
    .filter(([, terms]) => terms.some((term) => taskText.includes(term.toLowerCase())))
    .map(([tag]) => tag);
  return [...new Set(tags)];
}

function calculateSpecificity(skill: SkillEntry, skillTags: Set<string>): number {
  const normalizedName = normalizeSkillName(skill.name);
  const genericWords = ["skill", "agent", "tool", "helper"];
  const genericPenalty = genericWords.some((word) => normalizedName === word || normalizedName.endsWith(`-${word}`)) ? 3 : 0;
  const broadDescriptionPenalty = skill.description.length > 800 ? 4 : skill.description.length > 400 ? 2 : 0;
  return clamp(Math.min(10, Math.max(4, skillTags.size)) - genericPenalty - broadDescriptionPenalty, 0, 10);
}

function normalizeSkillTags(values: string[]): string[] {
  return [
    ...new Set(
      values.flatMap((value) => {
        const normalized = normalizeSkillName(value);
        return normalized ? [normalized, ...tokenize(value)] : [];
      }),
    ),
  ];
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}
