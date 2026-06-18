import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import path from "node:path";
import type { SkillIndex } from "../types/index.js";

export function indexPath(homeDir = homedir()): string {
  return path.join(homeDir, ".skill-compass", "index.json");
}

export function readIndex(homeDir = homedir()): SkillIndex | undefined {
  const filePath = indexPath(homeDir);
  if (!existsSync(filePath)) return undefined;
  return JSON.parse(readFileSync(filePath, "utf8")) as SkillIndex;
}

export function writeIndex(index: SkillIndex, homeDir = homedir()): string {
  const filePath = indexPath(homeDir);
  mkdirSync(path.dirname(filePath), { recursive: true });
  writeFileSync(filePath, `${JSON.stringify(index, null, 2)}\n`, "utf8");
  return filePath;
}
