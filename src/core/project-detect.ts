import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import type { ProjectDetection } from "../types/index.js";

export function detectProject(projectDir: string, configTags: string[] = []): ProjectDetection {
  const absoluteProject = path.resolve(projectDir);
  const tags = new Set(configTags.map((tag) => tag.toLowerCase()));

  const packageJsonPath = path.join(absoluteProject, "package.json");
  if (existsSync(packageJsonPath)) {
    tags.add("node");
    const packageJson = readJson(packageJsonPath);
    const dependencies = {
      ...(packageJson.dependencies ?? {}),
      ...(packageJson.devDependencies ?? {}),
    };
    if ("react" in dependencies) tags.add("react");
    if ("vite" in dependencies || existsAny(absoluteProject, ["vite.config.ts", "vite.config.js", "vite.config.mjs"])) {
      tags.add("vite");
    }
    if ("typescript" in dependencies || existsSync(path.join(absoluteProject, "tsconfig.json"))) tags.add("typescript");
    if ("next" in dependencies) tags.add("nextjs");
    if ("vue" in dependencies) tags.add("vue");
  }

  if (existsSync(path.join(absoluteProject, "pyproject.toml"))) tags.add("python");
  if (existsSync(path.join(absoluteProject, "requirements.txt"))) tags.add("python");
  if (existsSync(path.join(absoluteProject, "Cargo.toml"))) tags.add("rust");
  if (existsSync(path.join(absoluteProject, "go.mod"))) tags.add("go");
  if (existsAny(absoluteProject, [".github/workflows", "Jenkinsfile"])) tags.add("ci");

  return {
    project: absoluteProject,
    detectedTags: [...tags].sort(),
  };
}

function existsAny(root: string, names: string[]): boolean {
  return names.some((name) => existsSync(path.join(root, name)));
}

function readJson(filePath: string): {
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
} {
  try {
    return JSON.parse(readFileSync(filePath, "utf8"));
  } catch {
    return {};
  }
}
