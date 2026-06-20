import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const root = process.cwd();

describe("public package API", () => {
  it("builds the root library entrypoint declarations and JavaScript", () => {
    execFileSync(process.execPath, ["scripts/clean-dist.mjs"], { cwd: root, stdio: "pipe" });
    execFileSync(process.execPath, ["node_modules/typescript/bin/tsc", "-p", "tsconfig.build.json"], {
      cwd: root,
      stdio: "pipe",
    });

    const jsPath = path.join(root, "dist", "index.js");
    const dtsPath = path.join(root, "dist", "index.d.ts");

    expect(existsSync(jsPath)).toBe(true);
    expect(existsSync(dtsPath)).toBe(true);
    expect(readFileSync(dtsPath, "utf8")).toContain("rankSkills");
    expect(readFileSync(dtsPath, "utf8")).toContain("scanSkills");
  });

  it("reports the package version from the built CLI", () => {
    execFileSync(process.execPath, ["scripts/clean-dist.mjs"], { cwd: root, stdio: "pipe" });
    execFileSync(process.execPath, ["node_modules/typescript/bin/tsc", "-p", "tsconfig.build.json"], {
      cwd: root,
      stdio: "pipe",
    });

    const packageJson = JSON.parse(readFileSync(path.join(root, "package.json"), "utf8")) as { version: string };
    const cliVersion = execFileSync(process.execPath, ["dist/cli/index.js", "--version"], {
      cwd: root,
      encoding: "utf8",
    }).trim();

    expect(cliVersion).toBe(packageJson.version);
  });
});
