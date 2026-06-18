import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import path from "node:path";
import { globalConfigPath, projectConfigPath } from "./config.js";

export type ConfigInitScope = "global" | "project";

export interface ConfigInitOptions {
  scope: ConfigInitScope;
  homeDir?: string;
  projectDir?: string;
  force?: boolean;
}

export interface ConfigInitResult {
  path: string;
  created: boolean;
  message: string;
}

export function initConfig(options: ConfigInitOptions): ConfigInitResult {
  const targetPath =
    options.scope === "global"
      ? globalConfigPath(options.homeDir ?? homedir())
      : projectConfigPath(path.resolve(options.projectDir ?? process.cwd()));

  if (existsSync(targetPath) && !options.force) {
    return {
      path: targetPath,
      created: false,
      message: `Config already exists at ${targetPath}. Use --force to overwrite it.`,
    };
  }

  mkdirSync(path.dirname(targetPath), { recursive: true });
  writeFileSync(targetPath, defaultConfigTemplate(options.scope), "utf8");

  return {
    path: targetPath,
    created: true,
    message: `Created ${options.scope} config at ${targetPath}.`,
  };
}

function defaultConfigTemplate(scope: ConfigInitScope): string {
  if (scope === "global") {
    return `{
  // Skill roots scanned by default. Plugin cache is opt-in.
  "skillRoots": [
    "~/.codex/skills",
    "~/.agents/skills"
  ],

  "pin": [],
  "prefer": [],
  "ban": [],
  "tags": [],
  "defaultTaskHints": []
}
`;
  }

  return `{
  "tags": [],
  "defaultTaskHints": [],
  "pin": [],
  "prefer": [],
  "ban": []
}
`;
}
