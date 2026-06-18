# Changelog

All notable changes to this project will be documented in this file.

This project follows semantic versioning where practical.

## [0.2.0] - 2026-06-18

### Added

- Added `config init --global` and `config init --project`.
- Added `--home <path>` support for portable fixture and CI runs.
- Added structured JSON error output.
- Added checked-in fixture skills and fixture projects.
- Added fixture smoke tests.
- Added Windows/macOS/Linux CI on Node 20 and Node 22.
- Added npm package metadata, security notes, and publishing checks.

### Changed

- Switched build output to `dist/cli/index.js`.
- Switched build pipeline to `tsc -p tsconfig.build.json`.
- Expanded README for external users.

### Security

- Production dependency audit runs with `npm audit --omit=dev`.
- Plugin cache scanning remains opt-in.

## [0.1.0] - 2026-06-18

### Added

- Initial local CLI MVP.
- Added `scan`, `rank`, `explain`, and `config`.
- Added deterministic scoring, project detection, config merge, and duplicate handling.

