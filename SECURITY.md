# Security

Skill Compass is a local CLI. It reads local `SKILL.md` files, project manifests, and JSON/JSONC config files. It does not call an LLM API, does not upload skill content, and does not modify `AGENTS.md`.

## Trust Boundaries

- Skill files are local input and should be treated as untrusted data.
- Project files are local input and should be treated as untrusted data.
- CLI task text is user input.
- JSON output is data for agents/scripts, not executable instructions.

## v2 Security Checks

- Production dependency audit: `npm audit --omit=dev`
- CI installs with `npm ci` for lockfile reproducibility.
- Plugin cache is opt-in, not scanned by default.
- `--json` mode returns structured errors and does not print stack traces.
- The CLI does not delete, merge, or edit skill files.

## Reporting Issues

Open a GitHub issue with:

- Skill Compass version: `skill-compass --version`
- Node.js version: `node --version`
- Operating system
- Command that failed
- Redacted output

Do not include secrets, private skill content, or API keys in reports.
