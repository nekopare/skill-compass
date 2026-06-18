# Basic Example

This example runs Skill Compass against the repository fixtures.

```bash
npm install
npm run build
node dist/cli/index.js config init --global --home ./.skill-compass/tmp --json
node dist/cli/index.js scan --root tests/fixtures/skills --home ./.skill-compass/tmp
node dist/cli/index.js rank --task "fix a React/Vite build error" --project tests/fixtures/projects/react-vite --home ./.skill-compass/tmp --top 3
```

Use JSON output for scripts:

```bash
node dist/cli/index.js rank --task "fix a React/Vite build error" --project tests/fixtures/projects/react-vite --home ./.skill-compass/tmp --top 3 --json
```

