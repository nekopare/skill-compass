import path from "node:path";
import { loadConfig } from "./config.js";
import { applyDuplicateHandling, compareScoredSkills } from "./duplicate.js";
import { readIndex, writeIndex } from "./index-store.js";
import { detectProject } from "./project-detect.js";
import { scanSkills } from "./scan.js";
import { isBanned, matchesConfiguredSkill, scoreSkill } from "./scoring.js";
import type { RankOptions, RankResult, ScoredSkill, SkillEntry } from "../types/index.js";

export function rankSkills(options: RankOptions): RankResult {
  const homeDir = options.homeDir;
  const projectDir = path.resolve(options.projectDir ?? process.cwd());
  const top = options.top ?? 3;
  const loadedConfig = loadConfig({ homeDir, projectDir });
  const notices: string[] = [];
  let index = options.refresh ? undefined : readIndex(homeDir);

  if (!index) {
    const scan = scanSkills({ homeDir, roots: loadedConfig.config.skillRoots });
    index = scan.index;
    writeIndex(index, homeDir);
    notices.push("No index found or refresh requested. Scanned skill roots and created index.");
    notices.push(...scan.notices);
  } else if (index.skills.length === 0) {
    notices.push("Index contains no skills. Run skill-compass scan or check skill roots.");
  }

  const project = detectProject(projectDir, loadedConfig.config.tags);
  const skipped = [];
  const scored: ScoredSkill[] = [];

  for (const skill of index.skills) {
    if (isBanned(skill, loadedConfig.config)) {
      skipped.push({
        name: skill.name,
        path: skill.path,
        reason: "banned by config",
      });
      continue;
    }
    const item = scoreSkill(skill, options.task, project.detectedTags, loadedConfig.config);
    if (isBelowRelevanceThreshold(item, loadedConfig.config)) {
      skipped.push({
        name: skill.name,
        path: skill.path,
        reason: "below relevance threshold",
      });
      continue;
    }
    scored.push(item);
  }

  const deduped = applyDuplicateHandling(scored);
  const sorted = deduped.skills.sort(compareScoredSkills);
  const selected = forcePinnedIntoTop(sorted, loadedConfig.config.pin, top);

  return {
    task: options.task,
    project: project.project,
    detectedTags: project.detectedTags,
    configSources: loadedConfig.sources,
    notices,
    warnings: deduped.warnings,
    recommended: selected.map(toRecommended),
    skipped: [...skipped, ...deduped.skipped],
  };
}

function forcePinnedIntoTop(skills: ScoredSkill[], pinned: string[], top: number): ScoredSkill[] {
  const selected = skills.slice(0, top);
  for (const skill of skills) {
    if (!matchesConfiguredSkill(skill.skill, pinned)) continue;
    if (selected.some((item) => item.skill.path === skill.skill.path)) continue;
    if (selected.length < top) selected.push(skill);
    else selected[selected.length - 1] = skill;
  }
  return selected.sort(compareScoredSkills);
}

function isBelowRelevanceThreshold(item: ScoredSkill, config: { pin: string[]; prefer: string[] }): boolean {
  if (item.breakdown.task_match > 0 || item.breakdown.project_match > 0) return false;
  if (matchesConfiguredSkill(item.skill, config.pin) || matchesConfiguredSkill(item.skill, config.prefer)) return false;
  return true;
}

function toRecommended(item: ScoredSkill) {
  return {
    name: item.skill.name,
    description: item.skill.description,
    path: item.skill.path,
    score: Math.round(item.score),
    breakdown: item.breakdown,
    reasons: item.reasons,
    warnings: item.warnings.length ? item.warnings : undefined,
  };
}
