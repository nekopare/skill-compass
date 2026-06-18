import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { homedir } from "node:os";
import path from "node:path";
import { DEFAULT_CONFIG, expandHome } from "./config.js";
import type { ScanOptions, ScanResult, SkillEntry, SkillFrontmatter, SkillRoot, SkillSource } from "../types/index.js";

export function scanSkills(options: ScanOptions = {}): ScanResult {
  const homeDir = options.homeDir ?? homedir();
  const now = (options.now ?? new Date()).toISOString();
  const roots = resolveScanRoots(options, homeDir);
  const notices: string[] = [];
  const warnings = [];
  const skills: SkillEntry[] = [];
  const visited = new Set<string>();

  for (const root of roots) {
    const absoluteRoot = path.resolve(expandHome(root.path, homeDir));
    if (!existsSync(absoluteRoot)) {
      warnings.push({
        type: "missing-root",
        reason: `Skill root does not exist: ${absoluteRoot}`,
      });
      continue;
    }

    for (const skillPath of findSkillFiles(absoluteRoot)) {
      const resolvedSkillPath = path.resolve(skillPath);
      if (visited.has(resolvedSkillPath)) continue;
      visited.add(resolvedSkillPath);
      skills.push(readSkillFile(resolvedSkillPath, absoluteRoot, root.source));
    }
  }

  if (!options.includeCache && !options.allKnown) {
    notices.push("Plugin cache not scanned by default. Use --include-cache or --all-known to include it.");
  }

  return {
    index: {
      version: 1,
      createdAt: now,
      updatedAt: now,
      roots: roots.map((root) => ({
        path: path.resolve(expandHome(root.path, homeDir)),
        source: root.source,
      })),
      skills: skills.sort((a, b) => a.path.localeCompare(b.path)),
    },
    notices,
    warnings,
  };
}

export function readSkillFile(filePath: string, root: string, source: SkillSource): SkillEntry {
  const content = readFileSync(filePath, "utf8");
  const frontmatter = parseFrontmatter(content);
  const stats = statSync(filePath);
  const name = frontmatter.name?.trim() || path.basename(path.dirname(filePath));
  const description = frontmatter.description?.trim() || "";

  return {
    name,
    description,
    tags: frontmatter.tags ?? [],
    keywords: frontmatter.keywords ?? [],
    path: path.resolve(filePath),
    root: path.resolve(root),
    source,
    mtimeMs: stats.mtimeMs,
    contentHash: hashContent(content),
    frontmatter,
  };
}

export function parseFrontmatter(content: string): SkillFrontmatter {
  const normalized = content.replace(/^\uFEFF/, "");
  if (!normalized.startsWith("---")) return {};
  const lines = normalized.split(/\r?\n/);
  const frontmatter: SkillFrontmatter = {};

  for (let index = 1; index < lines.length; index += 1) {
    const line = lines[index];
    if (line.trim() === "---") break;
    const match = /^([A-Za-z0-9_-]+):\s*(.*)$/.exec(line);
    if (!match) continue;
    const [, key, rawValue] = match;
    if (key === "tags" || key === "keywords") {
      if (rawValue.trim()) {
        frontmatter[key] = parseInlineStringArray(rawValue);
        continue;
      }
      const parsed = parseBlockStringArray(lines, index + 1);
      frontmatter[key] = parsed.values;
      index = parsed.nextIndex - 1;
      continue;
    }
    frontmatter[key] = rawValue.replace(/^['"]|['"]$/g, "").trim();
  }

  return frontmatter;
}

function parseInlineStringArray(rawValue: string): string[] {
  const trimmed = rawValue.trim();
  if (!trimmed.startsWith("[") || !trimmed.endsWith("]")) return [];
  const inner = trimmed.slice(1, -1).trim();
  if (!inner) return [];
  return inner
    .split(",")
    .map((item) => normalizeYamlString(item))
    .filter(Boolean);
}

function parseBlockStringArray(lines: string[], startIndex: number): { values: string[]; nextIndex: number } {
  const values: string[] = [];
  let index = startIndex;
  for (; index < lines.length; index += 1) {
    const line = lines[index];
    if (line.trim() === "---") break;
    if (!/^\s+-\s+/.test(line)) break;
    const value = normalizeYamlString(line.replace(/^\s+-\s+/, ""));
    if (value) values.push(value);
  }
  return { values, nextIndex: index };
}

function normalizeYamlString(value: string): string {
  return value.trim().replace(/^['"]|['"]$/g, "").trim();
}

function resolveScanRoots(options: ScanOptions, homeDir: string): SkillRoot[] {
  const configuredRoots = options.roots?.length
    ? options.roots.map((root) => ({ path: root, source: inferSource(root) }))
    : DEFAULT_CONFIG.skillRoots.map((root) => ({ path: root, source: inferSource(root) }));

  const roots = [...configuredRoots];
  if (options.includeCache || options.allKnown) {
    for (const root of DEFAULT_CONFIG.optionalSkillRoots ?? []) {
      roots.push({ path: root, source: "plugin-cache" });
    }
  }

  return roots.map((root) => ({
    path: expandHome(root.path, homeDir),
    source: root.source,
  }));
}

function findSkillFiles(root: string): string[] {
  const found: string[] = [];
  const entries = readdirSync(root, { withFileTypes: true });

  for (const entry of entries) {
    const entryPath = path.join(root, entry.name);
    if (entry.isDirectory()) {
      found.push(...findSkillFiles(entryPath));
      continue;
    }
    if (entry.isFile() && entry.name === "SKILL.md") {
      found.push(entryPath);
    }
  }

  return found;
}

function inferSource(root: string): SkillSource {
  const normalized = root.replace(/\\/g, "/").toLowerCase();
  if (normalized.includes("/.codex/plugins/cache")) return "plugin-cache";
  if (normalized.includes("/.codex/skills")) return "codex";
  if (normalized.includes("/.agents/skills")) return "agents";
  return "configured";
}

function hashContent(content: string): string {
  return `sha256:${createHash("sha256").update(content).digest("hex")}`;
}
