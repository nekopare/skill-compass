# Implementation Plan: Skill Compass v2

## Overview

Upgrade the Node-compatible TypeScript CLI from local MVP to a reusable open-source CLI: reliable install, test, build, fixture smoke tests, CI, config initialization, stable JSON errors, and package verification.

## Architecture Decisions

- Core modules return structured data only; CLI owns printing and process exit codes.
- Use deterministic rule scoring; no embeddings or LLM API.
- Cache index at `~/.skill-compass/index.json`; `rank` auto-scans default roots if missing.
- Keep plugin cache opt-in to avoid noisy first-run results.
- Keep CLI/core only for v2; no Web UI.
- Build with `tsc -p tsconfig.build.json` to avoid platform-specific bundler issues.
- Use `--home <path>` for portable fixture, CI, and clean-room runs.

## Task List

### Phase 1: Foundation

- [x] Task 1: Initialize TypeScript CLI package
  - Acceptance: package scripts, TypeScript configs, build config, and CLI entrypoint exist.
  - Verify: `npm run typecheck`, `npm run build`, `npm run test`.
  - Files: `package.json`, `tsconfig.json`, `tsconfig.build.json`, `src/cli/index.ts`.

- [x] Task 2: Define shared types and text helpers
  - Acceptance: result, config, skill index, score, skipped, and warning types exist; text normalization is tested.
  - Verify: `npm run test -- text`.
  - Files: `src/types/index.ts`, `src/core/text.ts`, `tests/text.test.ts`.

### Checkpoint: Foundation

- [x] Typecheck passes.
- [x] Build succeeds.
- [x] Tests pass.

### Phase 2: Scan and Config

- [x] Task 3: Implement config loading, merge, and init
  - Acceptance: built-in defaults, global config, and project config merge correctly.
  - Verify: config tests cover override, array merge, and JSONC comments.
  - Files: `src/core/config.ts`, `src/core/config-init.ts`, `tests/config.test.ts`.

- [x] Task 4: Implement skill scanning and index writing
  - Acceptance: scanner finds `SKILL.md`, parses frontmatter name/description, hashes content, and writes index.
  - Verify: scan tests use fixture skill roots.
  - Files: `src/core/scan.ts`, `src/core/index-store.ts`, `tests/scan.test.ts`.

- [x] Task 5: Wire `scan` CLI
  - Acceptance: `skill-compass scan` writes index; `--json` prints structured output.
  - Verify: build then run CLI against fixture root.
  - Files: `src/cli/index.ts`.

### Checkpoint: Scan

- [x] `scan` works on fixtures.
- [x] `scan --json` is parseable.
- [x] Real default roots can be scanned without plugin cache by default.

### Phase 3: Ranking

- [x] Task 6: Implement project detection
  - Acceptance: detects tags from `package.json`, Vite config, TypeScript config, Python/Rust/Go manifests, and project config tags.
  - Verify: fixture project tests.
  - Files: `src/core/project-detect.ts`, `tests/project-detect.test.ts`.

- [x] Task 7: Implement scoring
  - Acceptance: score breakdown follows the spec and emits reasons.
  - Verify: scoring tests for task match, project match, specificity, pin/prefer/ban.
  - Files: `src/core/scoring.ts`, `tests/scoring.test.ts`.

- [x] Task 8: Implement duplicate handling
  - Acceptance: strong duplicates collapse; weak duplicates warn; skipped output includes rule and duplicate target.
  - Verify: duplicate tests.
  - Files: `src/core/duplicate.ts`, `tests/duplicate.test.ts`.

- [x] Task 9: Implement rank orchestration
  - Acceptance: `rank` loads/refreshes index, detects project, applies config, scores, deduplicates, returns stable top N.
  - Verify: integration tests over fixture skills and projects.
  - Files: `src/core/rank.ts`, `tests/rank.test.ts`.

### Checkpoint: Ranking

- [x] `rank` returns expected top results on fixtures.
- [x] `ban`, `pin`, and `prefer` have visible effects.
- [x] Strong duplicate output is deterministic.

### Phase 4: Explain and Dogfood

- [x] Task 10: Wire `rank`, `explain`, and `config` CLI commands
  - Acceptance: human output is compact; `--json` is stable; `explain` expands breakdowns.
  - Verify: CLI smoke tests or direct command runs.
  - Files: `src/cli/index.ts`, `tests/cli-output.test.ts`.

- [x] Task 11: Add fixture dogfood scenarios
  - Acceptance: 5-10 task scenarios assert expected skills or expected categories.
  - Verify: `npm run smoke:fixtures`.
  - Files: `tests/dogfood.test.ts`, `tests/fixtures/*`.

- [x] Task 12: Add README usage
  - Acceptance: README shows install, scan, rank, explain, config, JSON examples, CI, publishing checks, and v2 non-goals.
  - Verify: README examples match CLI flags.
  - Files: `README.md`.

- [x] Task 13: Add CI, package, and security checks
  - Acceptance: CI covers Windows/macOS/Linux and Node 20/22; production audit and pack dry run are documented.
  - Verify: `npm run verify`, `npm pack --dry-run`.
  - Files: `.github/workflows/ci.yml`, `SECURITY.md`, `package.json`.

### Checkpoint: Complete

- [x] `npm run test` passes.
- [x] `npm run typecheck` passes.
- [x] `npm run build` passes.
- [x] Fixture `scan`, `rank`, `explain`, and `config init` pass.
- [x] `npm run verify` passes.
- [x] `npm pack --dry-run` passes.

## Risks and Mitigations

| Risk | Impact | Mitigation |
| --- | --- | --- |
| Real skill libraries are noisy and duplicated | High | Deterministic duplicate handling and source priority |
| Scoring feels arbitrary | Medium | Emit full breakdown and reasons; keep weights in code obvious |
| JSON output polluted by notices | High | Core returns notices; CLI prints only JSON in JSON mode |
| Plugin cache overwhelms results | Medium | Keep cache opt-in |
| Windows path handling breaks tests | Medium | Normalize paths and use Node `path` utilities |

## Open Questions

- Whether to commit after each slice is left to the user; implementation will still keep changes small and verified.
