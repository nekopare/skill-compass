# Skill Compass

[![npm version](https://img.shields.io/npm/v/skill-compass.svg)](https://www.npmjs.com/package/skill-compass)
[![CI](https://github.com/QAQMOON/skill-compass/actions/workflows/ci.yml/badge.svg)](https://github.com/QAQMOON/skill-compass/actions)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

Local, explainable skill routing for Codex and other agent workflows.

Skill Compass scans local `SKILL.md` files, builds a local index, and recommends 1-3 relevant skills for a task. It is designed for users who have many Codex/agent skills installed and want routing that is stable, transparent, configurable, and script-friendly.

It does not call an LLM API, does not use embeddings, does not upload skill content, and does not modify `AGENTS.md`.

## Why

When a machine has dozens or hundreds of skills, simple name matching becomes noisy:

- duplicated skills appear in `.codex`, `.agents`, and plugin caches
- newly installed skills may accidentally outrank better long-term defaults
- project-specific preferences are hard to remember
- agents need machine-readable recommendations, not a giant static list

Skill Compass provides a local routing layer:

- scan local skill roots
- detect project tags from common manifests
- apply `pin`, `prefer`, and `ban` config
- collapse strong duplicates
- explain every recommendation
- return stable JSON for agents and scripts

## Requirements

- Node.js 20 or newer
- npm 10 or newer recommended

## Install

Install from npm:

```bash
npm install -g skill-compass
skill-compass --help
```

Without a global install:

```bash
npx skill-compass@latest --help
```

From source:

```bash
git clone https://github.com/QAQMOON/skill-compass.git
cd skill-compass
npm install
npm run verify
```

## Shortest Path

The shortest flow is:

```bash
npx skill-compass init
npx skill-compass scan
npx skill-compass rank --task "fix React/Vite build error" --project .
```

Example output:

```text
Recommended for: "fix React/Vite build error"
Project: C:\Users\alice\projects\app
Detected: node, react, typescript, vite
Config: C:\Users\alice\.skill-compass\config.jsonc

1. debugging-and-error-recovery  82
   Why: matches task keywords: fix, build, error, debug; matches project tags: typescript; preferred by config
   Path: C:\Users\alice\.codex\skills\debugging-and-error-recovery\SKILL.md
2. browser-testing-with-devtools  63
   Why: matches task keywords: browser, debug; matches project tags: react, vite
   Path: C:\Users\alice\.codex\skills\browser-testing-with-devtools\SKILL.md

Skipped:
- old-debugging: strong duplicate: duplicate of debugging-and-error-recovery
```

## 30 Second Tryout

Run against checked-in fixture skills without touching your real home directory:

```bash
npm install
npm run build
node dist/cli/index.js config init --global --home ./.skill-compass/tmp --json
node dist/cli/index.js scan --root tests/fixtures/skills --home ./.skill-compass/tmp
node dist/cli/index.js rank --task "修复 React/Vite 构建错误" --project tests/fixtures/projects/react-vite --home ./.skill-compass/tmp --top 3
```

Expected shape:

```text
Recommended for: "修复 React/Vite 构建错误"
Project: tests/fixtures/projects/react-vite
Detected: react, typescript, vite

1. debugging-and-error-recovery  ...
   Why: ...
```

## Real Local Usage

Initialize a global config:

```bash
skill-compass init
```

Scan default skill roots:

```bash
skill-compass scan
```

Default roots:

```text
~/.codex/skills
~/.agents/skills
```

Rank skills for a task:

```bash
skill-compass rank --task "修复 React/Vite 构建错误" --project . --top 3
```

Explain the decision:

```bash
skill-compass explain --task "做高端前端设计，去 AI 味" --project .
```

Check config and index health:

```bash
skill-compass config doctor --project .
```

Use JSON for agents and scripts:

```bash
skill-compass rank --task "review this API change" --project . --top 3 --json
```

## Companion Skill

Skill Compass includes a companion skill example for Codex, Claude, Gemini, or other agent runtimes:

```text
examples/companion-skill/SKILL.md
```

The companion skill tells an agent when to call Skill Compass and how to use the JSON result without loading every installed skill into context.

Recommended agent command:

```bash
skill-compass rank --task "<user task>" --project . --json
```

Agents should read `recommended` first, respect `skipped` and `warnings`, and load only the 1-3 skill files that are actually relevant. The companion skill also states that agents should not automatically edit `AGENTS.md` or scan plugin cache unless the user explicitly configured it.

## Library API

Skill Compass can also be used as a Node.js library:

```ts
import { rankSkills, scanSkills } from "skill-compass";

const scan = scanSkills({ roots: ["./tests/fixtures/skills"] });

const result = rankSkills({
  task: "fix React/Vite build error",
  projectDir: ".",
  top: 3
});

console.log(result.recommended.map((skill) => skill.name));
```

The public package entrypoint exports `rankSkills`, `scanSkills`, `explainRanking`, `doctorConfig`, `loadConfig`, `initConfig`, and the main TypeScript result/config types.

## Commands

| Command | Purpose |
| --- | --- |
| `skill-compass init` | Create a global config |
| `skill-compass scan` | Scan skill roots and write an index |
| `skill-compass rank --task "..." --project .` | Recommend top skills for a task |
| `skill-compass explain --task "..." --project .` | Show detailed ranking reasons |
| `skill-compass config` | Show effective config |
| `skill-compass config init --global` | Create global config |
| `skill-compass config init --project .` | Create project config |
| `skill-compass config doctor` | Check config, skill roots, plugin cache, and index health |

Development commands:

| Command | Purpose |
| --- | --- |
| `npm run test` | Run unit and integration tests |
| `npm run typecheck` | Run TypeScript type checking |
| `npm run build` | Build the CLI to `dist/cli/index.js` |
| `npm run smoke:fixtures` | Run CLI smoke tests against checked-in fixtures |
| `npm run audit:prod` | Audit production dependencies |
| `npm run verify` | Run typecheck, tests, build, fixture smoke, and production audit |

## Config

Global config:

```text
~/.skill-compass/config.jsonc
```

Project config:

```text
<project>/.skill-compass.jsonc
```

Project config is merged after global config.

Example global config:

```jsonc
{
  "skillRoots": [
    "~/.codex/skills",
    "~/.agents/skills"
  ],
  "pin": [],
  "prefer": ["debugging-and-error-recovery"],
  "ban": [],
  "tags": [],
  "defaultTaskHints": []
}
```

Example project config:

```jsonc
{
  "tags": ["react", "vite", "frontend", "high-quality-ui"],
  "defaultTaskHints": [
    "prefer polished UI",
    "avoid generic landing pages"
  ],
  "pin": ["design-taste-frontend"],
  "prefer": ["browser-testing-with-devtools"],
  "ban": ["outdated-react-skill"]
}
```

Use `--home <path>` to redirect config and index state for tests, CI, or portable runs:

```bash
skill-compass scan --root tests/fixtures/skills --home ./.skill-compass/tmp
```

## JSON Contract

`--json` prints JSON only, including errors.

Successful `rank --json` output:

```json
{
  "task": "修复 React/Vite 构建错误",
  "project": "C:/project",
  "detectedTags": ["react", "typescript", "vite"],
  "configSources": [],
  "notices": [],
  "warnings": [],
  "recommended": [
    {
      "name": "debugging-and-error-recovery",
      "description": "Debug errors and recover safely",
      "path": "C:/Users/alice/.codex/skills/debugging-and-error-recovery/SKILL.md",
      "score": 82,
      "breakdown": {
        "task_match": 35,
        "project_match": 10,
        "user_preference": 15,
        "specificity": 7,
        "duplicate_penalty": 0,
        "recency_adjustment": 0
      },
      "reasons": ["matches task keywords: debug, build"]
    }
  ],
  "skipped": []
}
```

JSON error output:

```json
{
  "error": {
    "code": "SKILL_COMPASS_ERROR",
    "message": "Reason for failure"
  }
}
```

Published JSON Schemas are available for scripts and agent integrations:

```text
schemas/rank-result.schema.json
schemas/config.schema.json
schemas/doctor-result.schema.json
```

Use `rank-result.schema.json` for `skill-compass rank --json` and `skill-compass explain --json`. Use `config.schema.json` for global and project config files. Use `doctor-result.schema.json` for `skill-compass config doctor --json`.

## Evaluation

Use fixed eval fixtures when changing ranking behavior:

```text
examples/eval-fixtures/tasks.json
```

The fixture format records task text, project path, top-N count, expected skills, and skills that must not be recommended. See [docs/eval.md](docs/eval.md) for the manual eval loop and fixture guidelines.

## Scoring

```text
score =
  task_match          0-40
  project_match       0-20
  user_preference     0-25
  specificity         0-10
  duplicate_penalty  -0-10
  recency_adjustment  -2..+2
```

Rules:

- `ban` excludes a skill.
- `pin` forces a skill into the candidate/recommendation pool.
- `prefer` adds weight without guaranteeing top rank.
- Strong duplicates are skipped.
- Weak duplicates stay visible with warnings and a small penalty.
- New installs are not preferred by default.

## Privacy And Safety

Skill Compass is local-first:

- it reads local `SKILL.md` files and project manifests
- it writes a local index under `~/.skill-compass`
- it does not call an LLM API
- it does not upload skill content
- it does not edit `AGENTS.md`
- it does not delete, merge, or rewrite skill files
- plugin cache scanning is opt-in

See [SECURITY.md](SECURITY.md) for issue reporting guidance.

## CI

GitHub Actions runs on Windows, macOS, and Linux with Node 20 and Node 22:

- `npm ci`
- `npm run typecheck`
- `npm run test`
- `npm run build`
- `npm run smoke:fixtures`
- `npm audit --omit=dev --audit-level=high`
- `npm pack --dry-run`

## Contributing

Contributions are welcome. Start with [CONTRIBUTING.md](CONTRIBUTING.md), then run:

```bash
npm install
npm run verify
```

For release steps, see [docs/release.md](docs/release.md).

Please follow the [Code of Conduct](CODE_OF_CONDUCT.md).

## Project Structure

```text
src/cli/              CLI wiring and output/error formatting
src/core/             Scan, config, rank, scoring, duplicate handling
src/types/            Public data types
tests/fixtures/       Portable fixture skills and projects
examples/             Usage examples
examples/companion-skill/
                      Agent companion skill example
examples/eval-fixtures/
                      Lightweight recommendation eval fixtures
schemas/              JSON Schemas for machine-readable output and config
docs/                 Spec, plan, and release notes
.github/workflows/    CI workflow
```

## Non-goals

- No Web UI.
- No embeddings or LLM API ranking.
- No automatic `AGENTS.md` edits.
- No automatic deletion or merging of skill files.
- No usage-history learning.

## License

MIT. See [LICENSE](LICENSE).
