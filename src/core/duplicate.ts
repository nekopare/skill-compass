import type { RankWarning, ScoredSkill, SkippedSkill } from "../types/index.js";
import { normalizeSkillName, normalizeText, tokenize } from "./text.js";

export interface DuplicateResult {
  skills: ScoredSkill[];
  skipped: SkippedSkill[];
  warnings: RankWarning[];
}

export function applyDuplicateHandling(scored: ScoredSkill[]): DuplicateResult {
  const skipped: SkippedSkill[] = [];
  const warnings: RankWarning[] = [];
  const byStrongKey = new Map<string, ScoredSkill>();

  const sorted = [...scored].sort(compareScoredSkills);
  for (const item of sorted) {
    const keys = strongDuplicateKeys(item);
    const key = keys.find((candidate) => byStrongKey.has(candidate));
    const existing = key ? byStrongKey.get(key) : undefined;
    if (!existing) {
      for (const candidate of keys) byStrongKey.set(candidate, item);
      continue;
    }

    skipped.push({
      name: item.skill.name,
      path: item.skill.path,
      reason: "strong duplicate",
      duplicateOf: existing.skill.name,
      duplicateRule: duplicateRuleForKey(key ?? ""),
    });
  }

  const kept = [...new Set(byStrongKey.values())].sort(compareScoredSkills);
  for (let i = 0; i < kept.length; i += 1) {
    for (let j = i + 1; j < kept.length; j += 1) {
      if (!isWeakDuplicate(kept[i], kept[j])) continue;
      kept[j].breakdown.duplicate_penalty = Math.min(kept[j].breakdown.duplicate_penalty, -3);
      kept[j].score -= 3;
      kept[j].warnings.push(`possible overlap with ${kept[i].skill.name}`);
      warnings.push({
        type: "weak-duplicate",
        skills: [kept[i].skill.name, kept[j].skill.name],
        reason: "similar normalized name or overlapping description keywords",
      });
    }
  }

  return {
    skills: kept.sort(compareScoredSkills),
    skipped,
    warnings,
  };
}

function strongDuplicateKeys(item: ScoredSkill): string[] {
  const description = normalizeText(item.skill.description);
  const keys = [];
  if (item.skill.contentHash) keys.push(`hash:${item.skill.contentHash}`);
  keys.push(`name:${normalizeSkillName(item.skill.name)}`);
  if (description) keys.push(`desc:${description}`);
  return keys;
}

function duplicateRuleForKey(key: string): string {
  if (key.startsWith("hash:")) return "same contentHash";
  if (key.startsWith("desc:")) return "same normalized description";
  return "same normalized name";
}

function isWeakDuplicate(a: ScoredSkill, b: ScoredSkill): boolean {
  const aName = normalizeSkillName(a.skill.name);
  const bName = normalizeSkillName(b.skill.name);
  if (aName === bName) return true;
  if (aName.includes(bName) || bName.includes(aName)) return true;

  const aTokens = new Set(tokenize(`${a.skill.name} ${a.skill.description}`));
  const bTokens = new Set(tokenize(`${b.skill.name} ${b.skill.description}`));
  const overlap = [...aTokens].filter((token) => bTokens.has(token));
  const denominator = Math.min(aTokens.size, bTokens.size) || 1;
  return overlap.length / denominator >= 0.5 && overlap.length >= 2;
}

export function compareScoredSkills(a: ScoredSkill, b: ScoredSkill): number {
  return b.score - a.score || sourcePriority(a) - sourcePriority(b) || a.skill.name.localeCompare(b.skill.name) || a.skill.path.localeCompare(b.skill.path);
}

function sourcePriority(item: ScoredSkill): number {
  switch (item.skill.source) {
    case "codex":
      return 1;
    case "agents":
      return 2;
    case "configured":
      return 3;
    case "plugin-cache":
      return 4;
    default:
      return 5;
  }
}
