import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const cli = path.join(repoRoot, "dist", "cli", "index.js");
const fixtureSkills = path.join(repoRoot, "tests", "fixtures", "skills");
const fixtureProject = path.join(repoRoot, "tests", "fixtures", "projects", "react-vite");
const home = mkdtempSync(path.join(tmpdir(), "skill-compass-smoke-"));

try {
  run(["init", "--home", home, "--json"]);
  run(["scan", "--root", fixtureSkills, "--home", home, "--json"]);

  const doctor = JSON.parse(run(["config", "doctor", "--project", fixtureProject, "--home", home, "--json"]));
  if (doctor.index.skillCount < 1) {
    throw new Error(`Expected doctor to report indexed skills, got ${doctor.index.skillCount}`);
  }

  const rank = JSON.parse(
    run([
      "rank",
      "--task",
      "修复 React/Vite 构建错误",
      "--project",
      fixtureProject,
      "--home",
      home,
      "--top",
      "3",
      "--json",
    ]),
  );
  const names = rank.recommended.map((skill) => skill.name);
  if (!names.includes("debugging-and-error-recovery")) {
    throw new Error(`Expected debugging-and-error-recovery in recommendations, got ${names.join(", ")}`);
  }

  JSON.parse(
    run([
      "explain",
      "--task",
      "做高端前端设计，去 AI 味",
      "--project",
      fixtureProject,
      "--home",
      home,
      "--top",
      "3",
      "--json",
    ]),
  );

  console.log("Fixture smoke passed.");
} finally {
  rmSync(home, { recursive: true, force: true });
}

function run(args) {
  return execFileSync(process.execPath, [cli, ...args], {
    cwd: repoRoot,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  });
}
