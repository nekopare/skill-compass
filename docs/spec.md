# Spec: Skill Compass v2

## Objective

Build Skill Compass v2: a local TypeScript/Node CLI that scans Codex/Agent `SKILL.md` files, creates an index, and recommends 1-3 relevant skills for a task using transparent rules.

The primary user is a developer or agent user with many installed skills across `.codex`, `.agents`, and optional plugin cache locations. Success means the tool can dogfood the local skill library and also be cloned, installed, tested, built, and smoke-tested by a new user on Windows, macOS, or Linux.

## Tech Stack

- Language: TypeScript
- Runtime: Node.js compatible CLI
- CLI framework: `commander`
- Config parsing: JSON and JSONC
- Tests: `vitest`
- Build: `tsc -p tsconfig.build.json`
- Package target: npm executable named `skill-compass`

## Commands

```text
npm install
npm run test
npm run build
npm run smoke:fixtures
npm run verify
npm run typecheck
npm run lint
npm run dev -- rank --task "修复 React 构建错误" --project .
node dist/cli/index.js scan
node dist/cli/index.js rank --task "修复 React 构建错误" --project . --json
node dist/cli/index.js explain --task "修复 React 构建错误" --project .
```

## Project Structure

```text
src/
  cli/
    index.ts             CLI command wiring and output formatting
  core/
    config-init.ts       Config template creation for global/project config
    config.ts            Global/project config loading and merge
    duplicate.ts         Strong/weak duplicate detection
    explain.ts           Audit details for one ranking operation
    index-store.ts       Index path, read/write, auto-scan fallback
    project-detect.ts    Project tag detection from obvious files
    rank.ts              Ranking orchestration
    scan.ts              Skill root scanning and SKILL.md parsing
    scoring.ts           Rule-based score breakdown
    text.ts              Tokenization and text helpers
  types/
    index.ts             Shared public types
tests/
  fixtures/              Fake skills and projects
  *.test.ts              Unit/integration tests
scripts/
  clean-dist.mjs         Cross-platform dist cleanup
  smoke-fixtures.mjs     CLI smoke test over checked-in fixtures
.github/workflows/
  ci.yml                 Windows/macOS/Linux CI
docs/
  spec.md
  plan.md
```

## Code Style

Use small pure functions in `core` and keep CLI formatting separate from ranking logic.

```ts
export function normalizeSkillName(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}
```

Conventions:

- Prefer explicit exported types for data crossing module boundaries.
- Keep filesystem effects in `scan`, `config`, and `index-store`.
- Return structured `notices`, `warnings`, `recommended`, and `skipped`; do not print from core.
- Use deterministic sorting for stable output.

## CLI Requirements

### `scan`

- Scans configured/default skill roots for `SKILL.md`.
- Default roots:
  - `~/.codex/skills`
  - `~/.agents/skills`
- Does not scan plugin cache by default.
- Supports:
  - `--root <path>` repeatable custom roots
  - `--include-cache`
  - `--all-known`
  - `--home <path>`
  - `--json`
- Writes `~/.skill-compass/index.json`.
- Includes skill name, description, path, root, source, `mtimeMs`, `contentHash`, and frontmatter.

### `rank`

- Reads index by default.
- If no index exists, scans default roots and creates one.
- Supports:
  - `--task <text>`
  - `--project <path>`
  - `--top <n>` default 3
  - `--json`
  - `--verbose`
  - `--refresh`
  - `--home <path>`
- Outputs 1-3 recommended skills by default.
- Applies project detection, config merge, scoring, and duplicate handling.

### `explain`

- Runs the same ranking path as `rank`.
- Expands score breakdown, config sources, duplicate decisions, skipped items, and warnings.

### `config`

- Supports inspecting effective config and initializing config templates.
- Config files:
  - Global: `~/.skill-compass/config.jsonc`
  - Project: `<project>/.skill-compass.jsonc`
- Merge order:
  - project config > global config > built-in defaults
- Supported fields:
  - `skillRoots`
  - `pin`
  - `prefer`
  - `ban`
  - `tags`
  - `defaultTaskHints`
- `config init --global` creates a global config template.
- `config init --project <path>` creates a project config template.
- `--home <path>` redirects the global config and index location for tests, fixtures, and CI.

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

- `ban` excludes a skill completely.
- `pin` forces a skill into the recommendation candidate pool and must be explained.
- `prefer` adds weight but does not guarantee top ranking.
- Recency is only a small tie-breaker.
- New installs are not preferred by default.

## Duplicate Handling

Strong duplicates are automatically collapsed, keeping the highest scoring item.

Strong duplicate rules:

- same normalized name
- same content hash
- same normalized description
- same basename plus very similar description
- obvious mirror/cache path duplicate

Tie-break source priority:

```text
project pinned path
> ~/.codex/skills
> ~/.agents/skills
> explicitly configured root
> plugin cache
```

Weak duplicates are not removed. They create warnings and may receive a small `duplicate_penalty`.

Weak duplicate rules:

- similar normalized name
- high description keyword overlap
- obvious general category overlap, such as browser QA skills

## Testing Strategy

Use `vitest` with fixture directories.

Core tests:

- config loading and merge
- scan parsing and index shape
- project detection tags
- scoring breakdown
- ban/pin/prefer behavior
- strong duplicate collapse
- weak duplicate warnings
- stable JSON output shape

Dogfood acceptance tests:

- high-end frontend design / less AI-looking UI
- React/Vite build failure
- code review
- debugging failed tests
- spec and planning
- README/documentation rewrite
- security hardening
- browser E2E/screenshot verification
- backend API design
- deployment/CI issue

## Boundaries

- Always:
  - Keep core output structured and deterministic.
  - Add or update tests for behavior changes.
  - Preserve human-readable and `--json` output compatibility.
  - Keep plugin cache opt-in.
- Ask first:
  - Adding an LLM or embeddings dependency.
  - Adding a Web UI.
  - Changing config file locations.
  - Writing outside the project directory or `~/.skill-compass`.
- Never:
  - Delete skill files.
  - Automatically edit `AGENTS.md`.
  - Treat plugin cache as default scan input.
  - Put non-JSON notices on stdout when `--json` is used.

## Success Criteria

- `scan` indexes real default roots and writes `~/.skill-compass/index.json`.
- `rank` returns stable top 1-3 recommendations with reasons.
- `rank --json` is parseable and includes full structured result fields.
- `explain` exposes score breakdown, config sources, skipped entries, and duplicate decisions.
- `ban`, `pin`, and `prefer` visibly affect ranking.
- Strong duplicates are skipped with `duplicateOf` and `duplicateRule`.
- Weak duplicates create warnings without automatic removal.
- Tests cover scoring, config merge, duplicate handling, scan parsing, and project detection.
- Dogfood scenarios run against local skills or fixtures and produce reasonable recommendations.
- `npm run verify` passes on a clean install.
- `npm pack --dry-run` includes only the intended package files.
- CI runs on Windows, macOS, and Linux for Node 20 and Node 22.

## Out of Scope for v2

- Web UI.
- Embeddings or LLM API ranking.
- Usage-history learning.
- Automatic AGENTS.md updates.
- Automatic deletion or merging of skill files.
- Complex duplicate clustering graphs.

## Open Questions

- Final npm package name can remain `skill-compass` unless it conflicts at publish time.
- Web UI and companion skill are future phases after CLI/core validation.
