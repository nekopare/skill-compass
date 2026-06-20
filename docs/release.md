# Release Guide

This guide describes the manual release flow for Skill Compass.

## Before Release

Confirm the working tree is clean:

```bash
git status --short
```

Run the full local verification suite:

```bash
npm ci
npm run verify
npm pack --dry-run
```

Check the CLI version:

```bash
node dist/cli/index.js --version
```

Check package metadata:

```bash
npm view skill-compass name version --json
```

If the package name is not available on npm, publish under a scoped name or rename before release.

## Version

Update `package.json` and `package-lock.json` together:

```bash
npm version patch --no-git-tag-version
```

Use `minor` for new user-facing features and `major` for breaking CLI or JSON contract changes.

Update `CHANGELOG.md` with the release date and notable changes.

## Publish To npm

Create the package locally:

```bash
npm pack
```

Inspect the tarball content in the `npm pack` output. It should include:

- `dist/`
- `README.md`
- `CHANGELOG.md`
- `CONTRIBUTING.md`
- `CODE_OF_CONDUCT.md`
- `LICENSE`
- `SECURITY.md`
- `docs/`
- `examples/`
- `package.json`

Publish:

```bash
npm publish
```

For scoped packages:

```bash
npm publish --access public
```

## Tag And GitHub Release

```bash
git add package.json package-lock.json CHANGELOG.md docs/release.md
git commit -m "chore: release vX.Y.Z"
git tag vX.Y.Z
git push origin main --tags
```

Create a GitHub release from the tag and paste the matching changelog section.

## Post-release Smoke Test

After npm publishes:

```bash
npx skill-compass@latest --version
npx skill-compass@latest --help
```

If the package name changed, replace `skill-compass` with the published package name.
