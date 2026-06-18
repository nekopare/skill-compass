# Contributing

Thanks for helping improve Skill Compass.

Skill Compass is intentionally small and local-first. The main design goal is not to guess like an LLM; it is to provide transparent, deterministic, configurable skill routing that users and agents can audit.

## Development Setup

```bash
git clone https://github.com/nekopare/skill-compass.git
cd skill-compass
npm install
npm run verify
```

## Common Commands

| Command | Purpose |
| --- | --- |
| `npm run typecheck` | TypeScript type checking |
| `npm run test` | Unit and integration tests |
| `npm run build` | Build `dist/cli/index.js` |
| `npm run smoke:fixtures` | Run CLI smoke tests on fixtures |
| `npm run audit:prod` | Audit production dependencies |
| `npm run verify` | Run all local quality gates |

## Design Constraints

Keep these constraints unless a maintainer explicitly accepts a design change:

- no LLM or embedding dependency in the default ranking path
- no automatic edits to `AGENTS.md`
- no deletion, merging, or rewriting of user skill files
- plugin cache scanning remains opt-in
- `--json` must print valid JSON only
- core modules return structured data and do not print directly
- CLI output can be human-friendly, but JSON output must remain stable

## Pull Request Checklist

Before opening a PR:

- run `npm run verify`
- add or update tests for behavior changes
- update README/docs when changing CLI flags or JSON output
- keep changes focused on one topic
- avoid committing generated output such as `dist/`, `.skill-compass/`, or `*.tgz`

## Commit Style

Use concise conventional-style messages:

```text
feat: add config init command
fix: keep json error output parseable
docs: add release checklist
test: cover duplicate ranking behavior
chore: update ci matrix
```

## Reporting Bugs

Use the GitHub bug report template and include:

- Skill Compass version
- Node.js version
- operating system
- the exact command
- redacted output

Do not paste secrets, API keys, private skill content, or private project files.

