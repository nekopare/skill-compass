export interface SkillFrontmatter {
  name?: string;
  description?: string;
  [key: string]: unknown;
}

export interface SkillEntry {
  name: string;
  description: string;
  path: string;
  root: string;
  source: SkillSource;
  mtimeMs: number;
  contentHash: string;
  frontmatter: SkillFrontmatter;
}

export type SkillSource = "codex" | "agents" | "plugin-cache" | "configured" | "unknown";

export interface SkillRoot {
  path: string;
  source: SkillSource;
}

export interface SkillIndex {
  version: 1;
  createdAt: string;
  updatedAt: string;
  roots: SkillRoot[];
  skills: SkillEntry[];
}

export interface SkillCompassConfig {
  skillRoots: string[];
  optionalSkillRoots?: string[];
  pin: string[];
  prefer: string[];
  ban: string[];
  tags: string[];
  defaultTaskHints: string[];
}

export interface LoadedConfig {
  config: SkillCompassConfig;
  sources: string[];
}

export interface ConfigLoadOptions {
  homeDir?: string;
  projectDir?: string;
}

export interface ScanOptions {
  homeDir?: string;
  roots?: string[];
  includeCache?: boolean;
  allKnown?: boolean;
  now?: Date;
}

export interface ScanResult {
  index: SkillIndex;
  notices: string[];
  warnings: RankWarning[];
}

export interface ScoreBreakdown {
  task_match: number;
  project_match: number;
  user_preference: number;
  specificity: number;
  duplicate_penalty: number;
  recency_adjustment: number;
}

export interface ProjectDetection {
  project: string;
  detectedTags: string[];
}

export interface ScoredSkill {
  skill: SkillEntry;
  score: number;
  breakdown: ScoreBreakdown;
  reasons: string[];
  warnings: string[];
}

export interface RecommendedSkill {
  name: string;
  description: string;
  path: string;
  score: number;
  breakdown: ScoreBreakdown;
  reasons: string[];
  warnings?: string[];
}

export interface SkippedSkill {
  name: string;
  path?: string;
  reason: string;
  duplicateOf?: string;
  duplicateRule?: string;
}

export interface RankWarning {
  type: string;
  skills?: string[];
  reason: string;
}

export interface RankResult {
  task: string;
  project: string;
  detectedTags: string[];
  configSources: string[];
  notices: string[];
  warnings: RankWarning[];
  recommended: RecommendedSkill[];
  skipped: SkippedSkill[];
}

export interface RankOptions {
  task: string;
  projectDir?: string;
  top?: number;
  refresh?: boolean;
  homeDir?: string;
}
