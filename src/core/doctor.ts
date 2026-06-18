import { existsSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import path from "node:path";
import { parse, type ParseError } from "jsonc-parser";
import { DEFAULT_CONFIG, expandHome, globalConfigPath, loadConfig, projectConfigPath } from "./config.js";
import { indexPath, readIndex } from "./index-store.js";
import type {
  DoctorCheck,
  DoctorIndexInfo,
  DoctorResult,
  DoctorRootCheck,
  DoctorStatus,
  SkillIndex,
} from "../types/index.js";

export interface DoctorOptions {
  homeDir?: string;
  projectDir?: string;
  maxIndexAgeDays?: number;
}

const DEFAULT_MAX_INDEX_AGE_DAYS = 7;

export function doctorConfig(options: DoctorOptions = {}): DoctorResult {
  const home = path.resolve(options.homeDir ?? homedir());
  const project = path.resolve(options.projectDir ?? process.cwd());
  const maxIndexAgeDays = options.maxIndexAgeDays ?? DEFAULT_MAX_INDEX_AGE_DAYS;
  const configChecks = [
    checkConfigFile("global config", globalConfigPath(home)),
    checkConfigFile("project config", projectConfigPath(project), { optional: true }),
  ];
  const hasConfigError = configChecks.some((check) => check.status === "error");
  const notices: string[] = [];
  let configSources: string[] = [];
  let skillRoots = DEFAULT_CONFIG.skillRoots.map((root) => expandHome(root, home));
  let optionalSkillRoots = (DEFAULT_CONFIG.optionalSkillRoots ?? []).map((root) => expandHome(root, home));

  if (!hasConfigError) {
    const loaded = loadConfig({ homeDir: home, projectDir: project });
    configSources = loaded.sources;
    skillRoots = loaded.config.skillRoots;
    optionalSkillRoots = loaded.config.optionalSkillRoots ?? [];
  } else {
    notices.push("Fix invalid config before trusting effective root checks.");
  }

  const rootChecks = skillRoots.map((root) => checkRoot(root));
  const index = checkIndex(home, maxIndexAgeDays);
  const pluginCache = checkPluginCache(skillRoots, optionalSkillRoots);
  const status = summarizeStatus([
    ...configChecks,
    ...rootChecks,
    pluginCache,
    {
      name: "index",
      status: index.status,
      message: index.message,
      path: index.path,
    },
  ]);

  return {
    status,
    home,
    project,
    configSources,
    configChecks,
    rootChecks,
    index,
    pluginCache,
    notices,
  };
}

function checkConfigFile(name: string, filePath: string, options: { optional?: boolean } = {}): DoctorCheck {
  if (!existsSync(filePath)) {
    return {
      name,
      status: options.optional ? "ok" : "warning",
      message: options.optional ? "not found (optional)" : "not found",
      path: filePath,
    };
  }

  const errors: ParseError[] = [];
  parse(readFileSync(filePath, "utf8"), errors, { allowTrailingComma: true });
  if (errors.length) {
    return {
      name,
      status: "error",
      message: `invalid JSONC (${errors.length} parse error${errors.length === 1 ? "" : "s"})`,
      path: filePath,
    };
  }

  return {
    name,
    status: "ok",
    message: "parseable",
    path: filePath,
  };
}

function checkRoot(root: string): DoctorRootCheck {
  const absoluteRoot = path.resolve(root);
  const exists = existsSync(absoluteRoot);
  return {
    name: "skill root",
    status: exists ? "ok" : "warning",
    message: exists ? "exists" : "missing",
    path: absoluteRoot,
    exists,
  };
}

function checkIndex(home: string, maxIndexAgeDays: number): DoctorIndexInfo {
  const filePath = indexPath(home);
  if (!existsSync(filePath)) {
    return {
      path: filePath,
      exists: false,
      status: "warning",
      message: "index not found; run skill-compass scan",
      skillCount: 0,
      rootCount: 0,
    };
  }

  try {
    const index = readIndex(home) as SkillIndex;
    const ageDays = calculateAgeDays(index.updatedAt);
    const stale = ageDays !== undefined && ageDays > maxIndexAgeDays;
    return {
      path: filePath,
      exists: true,
      status: stale ? "warning" : "ok",
      message: stale ? `index is older than ${maxIndexAgeDays} days` : "index exists",
      skillCount: index.skills.length,
      rootCount: index.roots.length,
      updatedAt: index.updatedAt,
      ageDays,
    };
  } catch (error) {
    return {
      path: filePath,
      exists: true,
      status: "error",
      message: `index is not readable JSON: ${error instanceof Error ? error.message : String(error)}`,
      skillCount: 0,
      rootCount: 0,
    };
  }
}

function checkPluginCache(skillRoots: string[], optionalSkillRoots: string[]): DoctorCheck {
  const enabled = skillRoots.some(isPluginCacheRoot);
  const knownRoots = optionalSkillRoots.length ? optionalSkillRoots : DEFAULT_CONFIG.optionalSkillRoots ?? [];
  const existingKnownRoots = knownRoots.map((root) => path.resolve(root)).filter((root) => existsSync(root));

  if (enabled) {
    return {
      name: "plugin cache",
      status: "ok",
      message: "enabled in skillRoots",
    };
  }

  return {
    name: "plugin cache",
    status: "ok",
    message: existingKnownRoots.length
      ? "not enabled; use scan --include-cache or add an explicit cache root if you want plugin skills"
      : "not enabled; no known plugin cache root found",
    path: existingKnownRoots[0],
  };
}

function calculateAgeDays(updatedAt: string): number | undefined {
  const timestamp = Date.parse(updatedAt);
  if (!Number.isFinite(timestamp)) return undefined;
  const ageMs = Date.now() - timestamp;
  return Math.max(0, Math.round((ageMs / 86_400_000) * 10) / 10);
}

function isPluginCacheRoot(root: string): boolean {
  return root.replace(/\\/g, "/").toLowerCase().includes("/.codex/plugins/cache");
}

function summarizeStatus(checks: Array<{ status: DoctorStatus }>): DoctorStatus {
  if (checks.some((check) => check.status === "error")) return "error";
  if (checks.some((check) => check.status === "warning")) return "warning";
  return "ok";
}
