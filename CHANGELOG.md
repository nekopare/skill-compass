# Changelog

All notable changes to this project will be documented in this file.

This project follows semantic versioning where practical.

## [Unreleased]

### Added

- Added a companion skill example for agent runtimes that call Skill Compass before loading local skills.
- Added JSON Schemas for rank results, config files, and config doctor results.
- Added a public Node.js library entrypoint for core Skill Compass APIs.
- Added lightweight eval fixture documentation for recommendation quality checks.

### Fixed

- Fixed CLI `--version` reporting by reading the package version instead of using a hard-coded value.

## [0.2.2] - 2026-06-21

### Changed

- Included README-linked community documents in the npm package files list.
- Replaced hard-coded old release version examples in the release guide with version placeholders.

## [0.2.1] - 2026-06-19

### Changed

- Updated README install guidance and badges for the published npm package.
- Included `docs/` in the npm package because README links to release documentation.
- Reduced normal `config doctor` states, such as optional project config absence and plugin cache opt-out, from warnings to OK.

### Fixed

- Added a rank notice when an existing index contains no skills.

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
- Skill scoring now uses `tags` and `keywords` from `SKILL.md` frontmatter before falling back to built-in skill tag hints.

### Security

- Production dependency audit runs with `npm audit --omit=dev`.
- Plugin cache scanning remains opt-in.

### Fixed

- Fixed frontmatter parsing for inline and block YAML arrays such as `tags: [frontend, ui]` and `tags:\n  - frontend`.
- Fixed irrelevant skills appearing in recommendations by skipping non-pinned, non-preferred skills below the relevance threshold.

## [0.1.0] - 2026-06-18

### Added

- Initial local CLI MVP.
- Added `scan`, `rank`, `explain`, and `config`.
- Added deterministic scoring, project detection, config merge, and duplicate handling.
