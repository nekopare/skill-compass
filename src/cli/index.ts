#!/usr/bin/env node
import { Command } from "commander";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { readFileSync } from "node:fs";
import { initConfig } from "../core/config-init.js";
import { loadConfig } from "../core/config.js";
import { doctorConfig } from "../core/doctor.js";
import { explainRanking } from "../core/explain.js";
import { writeIndex } from "../core/index-store.js";
import { rankSkills } from "../core/rank.js";
import { scanSkills } from "../core/scan.js";
import { formatCliError } from "./errors.js";
import type { DoctorResult, RankResult, ScanResult } from "../types/index.js";

const program = new Command();

program
  .name("skill-compass")
  .description("Local, explainable skill router for Codex and agent skills.")
  .version(readPackageVersion());

program
  .command("scan")
  .description("Scan local SKILL.md roots and build an index.")
  .option("--root <path>", "Skill root to scan; can be repeated", collect, [] as string[])
  .option("--include-cache", "Include common plugin cache roots")
  .option("--all-known", "Scan default roots and optional known roots")
  .option("--home <path>", "Override home directory for config and index")
  .option("--json", "Print machine-readable JSON")
  .action((options: { root: string[]; includeCache?: boolean; allKnown?: boolean; home?: string; json?: boolean }) => {
    runAction(Boolean(options.json), () => {
      const homeDir = options.home;
      const loaded = loadConfig({ homeDir });
      const roots = options.root.length ? options.root : loaded.config.skillRoots;
      const result = scanSkills({
        homeDir,
        roots,
        includeCache: options.includeCache,
        allKnown: options.allKnown,
      });
      const writtenPath = writeIndex(result.index, homeDir);
      if (options.json) {
        printJson({
          indexPath: writtenPath,
          roots: result.index.roots,
          skillCount: result.index.skills.length,
          skills: result.index.skills,
          notices: result.notices,
          warnings: result.warnings,
        });
        return;
      }
      printScan(result, writtenPath);
    });
  });

program
  .command("init")
  .description("Create a global Skill Compass config file.")
  .option("--home <path>", "Override home directory for global config")
  .option("--force", "Overwrite an existing config")
  .option("--json", "Print machine-readable JSON")
  .action((options: { home?: string; force?: boolean; json?: boolean }) => {
    runAction(Boolean(options.json), () => {
      const result = initConfig({
        scope: "global",
        homeDir: options.home,
        force: options.force,
      });
      if (options.json) {
        printJson(result);
        return;
      }
      console.log(result.message);
    });
  });

program
  .command("rank")
  .description("Rank skills for a task and project.")
  .requiredOption("--task <task>", "Task description")
  .option("--project <path>", "Project path", process.cwd())
  .option("--top <number>", "Number of recommendations", parseInteger, 3)
  .option("--home <path>", "Override home directory for config and index")
  .option("--json", "Print machine-readable JSON")
  .option("--verbose", "Print score breakdowns")
  .option("--refresh", "Refresh the skill index before ranking")
  .action((options: { task: string; project: string; top: number; home?: string; json?: boolean; verbose?: boolean; refresh?: boolean }) => {
    runAction(Boolean(options.json), () => {
      const result = rankSkills({
        task: options.task,
        projectDir: options.project,
        top: options.top,
        refresh: options.refresh,
        homeDir: options.home,
      });
      if (options.json) {
        printJson(result);
        return;
      }
      printRank(result, Boolean(options.verbose));
    });
  });

program
  .command("explain")
  .description("Explain a ranking decision with full score details.")
  .requiredOption("--task <task>", "Task description")
  .option("--project <path>", "Project path", process.cwd())
  .option("--top <number>", "Number of recommendations", parseInteger, 3)
  .option("--home <path>", "Override home directory for config and index")
  .option("--json", "Print machine-readable JSON")
  .option("--refresh", "Refresh the skill index before explaining")
  .action((options: { task: string; project: string; top: number; home?: string; json?: boolean; refresh?: boolean }) => {
    runAction(Boolean(options.json), () => {
      const result = explainRanking({
        task: options.task,
        projectDir: options.project,
        top: options.top,
        refresh: options.refresh,
        homeDir: options.home,
      });
      if (options.json) {
        printJson(result);
        return;
      }
      printRank(result, true);
    });
  });

const configCommand = program
  .command("config")
  .description("Inspect or initialize Skill Compass config.");

configCommand
  .command("show", { isDefault: true })
  .description("Print the effective Skill Compass config.")
  .option("--project <path>", "Project path", process.cwd())
  .option("--home <path>", "Override home directory for config")
  .option("--json", "Print machine-readable JSON")
  .action((options: { project: string; home?: string; json?: boolean }) => {
    runAction(Boolean(options.json), () => {
      const result = loadConfig({ projectDir: options.project, homeDir: options.home });
      if (options.json) {
        printJson(result);
        return;
      }
      console.log("Config sources:");
      if (!result.sources.length) console.log("- built-in defaults only");
      for (const source of result.sources) console.log(`- ${source}`);
      console.log("");
      console.log("Skill roots:");
      for (const root of result.config.skillRoots) console.log(`- ${root}`);
      console.log("");
      console.log(`Pinned: ${formatList(result.config.pin)}`);
      console.log(`Preferred: ${formatList(result.config.prefer)}`);
      console.log(`Banned: ${formatList(result.config.ban)}`);
      console.log(`Tags: ${formatList(result.config.tags)}`);
    });
  });

configCommand
  .command("init")
  .description("Create a global or project config file.")
  .option("--global", "Create ~/.skill-compass/config.jsonc")
  .option("--project <path>", "Create <project>/.skill-compass.jsonc", process.cwd())
  .option("--home <path>", "Override home directory for global config")
  .option("--force", "Overwrite an existing config")
  .option("--json", "Print machine-readable JSON")
  .action((options: { global?: boolean; project: string; home?: string; force?: boolean; json?: boolean }) => {
    runAction(Boolean(options.json), () => {
      const result = initConfig({
        scope: options.global ? "global" : "project",
        homeDir: options.home,
        projectDir: options.project,
        force: options.force,
      });
      if (options.json) {
        printJson(result);
        return;
      }
      console.log(result.message);
    });
  });

configCommand
  .command("doctor")
  .description("Check config, skill roots, plugin cache, and index health.")
  .option("--project <path>", "Project path", process.cwd())
  .option("--home <path>", "Override home directory for config and index")
  .option("--json", "Print machine-readable JSON")
  .action((options: { project: string; home?: string; json?: boolean }) => {
    runAction(Boolean(options.json), () => {
      const result = doctorConfig({ projectDir: options.project, homeDir: options.home });
      if (options.json) {
        printJson(result);
        return;
      }
      printDoctor(result);
    });
  });

program.parse();

function runAction(jsonMode: boolean, action: () => void): void {
  try {
    action();
  } catch (error) {
    if (jsonMode) {
      printJson(formatCliError(error));
    } else {
      console.error(`Error: ${formatCliError(error).error.message}`);
    }
    process.exitCode = 1;
  }
}

function printScan(result: ScanResult, writtenPath: string): void {
  console.log(`Index written: ${writtenPath}`);
  console.log(`Skills indexed: ${result.index.skills.length}`);
  console.log("Roots:");
  for (const root of result.index.roots) console.log(`- ${root.path} (${root.source})`);
  if (result.notices.length) {
    console.log("");
    console.log("Notices:");
    for (const notice of result.notices) console.log(`- ${notice}`);
  }
  if (result.warnings.length) {
    console.log("");
    console.log("Warnings:");
    for (const warning of result.warnings) console.log(`- ${warning.reason}`);
  }
}

function printRank(result: RankResult, verbose: boolean): void {
  console.log(`Recommended for: "${result.task}"`);
  console.log(`Project: ${result.project}`);
  console.log(`Detected: ${formatList(result.detectedTags)}`);
  if (result.configSources.length) console.log(`Config: ${result.configSources.join(", ")}`);
  if (result.notices.length) {
    console.log("");
    console.log("Notices:");
    for (const notice of result.notices) console.log(`- ${notice}`);
  }

  console.log("");
  if (!result.recommended.length) {
    console.log("No recommended skills.");
  }
  result.recommended.forEach((skill, index) => {
    console.log(`${index + 1}. ${skill.name}  ${skill.score}`);
    console.log(`   Why: ${skill.reasons.join("; ")}`);
    console.log(`   Path: ${skill.path}`);
    if (skill.warnings?.length) console.log(`   Warnings: ${skill.warnings.join("; ")}`);
    if (verbose) console.log(`   Breakdown: ${JSON.stringify(skill.breakdown)}`);
  });

  if (result.skipped.length) {
    console.log("");
    console.log("Skipped:");
    for (const skipped of result.skipped.slice(0, 10)) {
      const detail = skipped.duplicateOf ? `: duplicate of ${skipped.duplicateOf}` : "";
      console.log(`- ${skipped.name}: ${skipped.reason}${detail}`);
    }
  }
  if (result.warnings.length) {
    console.log("");
    console.log("Warnings:");
    for (const warning of result.warnings.slice(0, 10)) console.log(`- ${warning.reason}`);
  }
}

function printJson(value: unknown): void {
  console.log(JSON.stringify(value, null, 2));
}

function readPackageVersion(): string {
  try {
    const cliDir = dirname(fileURLToPath(import.meta.url));
    const packagePath = resolve(cliDir, "../../package.json");
    const packageJson = JSON.parse(readFileSync(packagePath, "utf8")) as { version?: string };
    return packageJson.version ?? "0.0.0";
  } catch {
    return "0.0.0";
  }
}

function printDoctor(result: DoctorResult): void {
  console.log("Skill Compass doctor");
  console.log(`Status: ${result.status}`);
  console.log(`Home: ${result.home}`);
  console.log(`Project: ${result.project}`);
  console.log("");

  console.log("Config:");
  for (const check of result.configChecks) {
    console.log(`- ${check.status.toUpperCase()} ${check.name}: ${check.message}${check.path ? ` (${check.path})` : ""}`);
  }
  console.log(`Config sources: ${result.configSources.length ? result.configSources.join(", ") : "built-in defaults only"}`);

  console.log("");
  console.log("Skill roots:");
  for (const check of result.rootChecks) {
    console.log(`- ${check.status.toUpperCase()} ${check.path}: ${check.message}`);
  }

  console.log("");
  console.log("Index:");
  console.log(`- ${result.index.status.toUpperCase()} ${result.index.message}`);
  console.log(`  Path: ${result.index.path}`);
  console.log(`  Skills: ${result.index.skillCount}`);
  console.log(`  Roots: ${result.index.rootCount}`);
  if (result.index.updatedAt) console.log(`  Updated: ${result.index.updatedAt}`);

  console.log("");
  console.log("Plugin cache:");
  console.log(`- ${result.pluginCache.status.toUpperCase()} ${result.pluginCache.message}`);

  if (result.notices.length) {
    console.log("");
    console.log("Notices:");
    for (const notice of result.notices) console.log(`- ${notice}`);
  }
}

function collect(value: string, previous: string[]): string[] {
  return [...previous, value];
}

function parseInteger(value: string): number {
  const parsed = Number.parseInt(value, 10);
  if (!Number.isFinite(parsed) || parsed < 1) throw new Error(`Invalid number: ${value}`);
  return parsed;
}

function formatList(values: string[]): string {
  return values.length ? values.join(", ") : "(none)";
}
