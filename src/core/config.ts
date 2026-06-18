import { existsSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import path from "node:path";
import { parse } from "jsonc-parser";
import type { ConfigLoadOptions, LoadedConfig, SkillCompassConfig } from "../types/index.js";

type PartialConfig = Partial<SkillCompassConfig> & {
  global?: Partial<SkillCompassConfig>;
};

export const DEFAULT_CONFIG: SkillCompassConfig = {
  skillRoots: ["~/.codex/skills", "~/.agents/skills"],
  optionalSkillRoots: ["~/.codex/plugins/cache"],
  pin: [],
  prefer: [],
  ban: [],
  tags: [],
  defaultTaskHints: [],
};

export function expandHome(input: string, homeDir = homedir()): string {
  if (input === "~") return homeDir;
  if (input.startsWith("~/") || input.startsWith("~\\")) {
    return path.join(homeDir, input.slice(2));
  }
  return input;
}

export function globalConfigPath(homeDir = homedir()): string {
  return path.join(homeDir, ".skill-compass", "config.jsonc");
}

export function projectConfigPath(projectDir: string): string {
  return path.join(projectDir, ".skill-compass.jsonc");
}

export function loadConfig(options: ConfigLoadOptions = {}): LoadedConfig {
  const homeDir = options.homeDir ?? homedir();
  const projectDir = options.projectDir ? path.resolve(options.projectDir) : undefined;
  const sources: string[] = [];
  let config = cloneConfig(DEFAULT_CONFIG);

  const globalPath = globalConfigPath(homeDir);
  if (existsSync(globalPath)) {
    const globalConfig = readJsoncConfig(globalPath);
    config = mergeConfig(config, globalConfig.global ?? {});
    config = mergeConfig(config, globalConfig);
    sources.push(globalPath);
  }

  if (projectDir) {
    const projectPath = projectConfigPath(projectDir);
    if (existsSync(projectPath)) {
      config = mergeConfig(config, readJsoncConfig(projectPath));
      sources.push(projectPath);
    }
  }

  return {
    config: {
      ...config,
      skillRoots: config.skillRoots.map((root) => expandHome(root, homeDir)),
      optionalSkillRoots: config.optionalSkillRoots?.map((root) => expandHome(root, homeDir)),
    },
    sources,
  };
}

export function mergeConfig(base: SkillCompassConfig, override: PartialConfig): SkillCompassConfig {
  return {
    skillRoots: mergeArray(base.skillRoots, override.skillRoots),
    optionalSkillRoots: mergeArray(base.optionalSkillRoots ?? [], override.optionalSkillRoots),
    pin: mergeArray(base.pin, override.pin),
    prefer: mergeArray(base.prefer, override.prefer),
    ban: mergeArray(base.ban, override.ban),
    tags: mergeArray(base.tags, override.tags),
    defaultTaskHints: mergeArray(base.defaultTaskHints, override.defaultTaskHints),
  };
}

function readJsoncConfig(filePath: string): PartialConfig {
  const content = readFileSync(filePath, "utf8");
  const parsed = parse(content);
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
  return parsed as PartialConfig;
}

function cloneConfig(config: SkillCompassConfig): SkillCompassConfig {
  return {
    skillRoots: [...config.skillRoots],
    optionalSkillRoots: [...(config.optionalSkillRoots ?? [])],
    pin: [...config.pin],
    prefer: [...config.prefer],
    ban: [...config.ban],
    tags: [...config.tags],
    defaultTaskHints: [...config.defaultTaskHints],
  };
}

function mergeArray<T>(base: T[], override?: T[]): T[] {
  if (!override) return [...base];
  return Array.from(new Set([...base, ...override]));
}
