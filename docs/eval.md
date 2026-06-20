# Evaluation Fixtures

Skill Compass ranking should be checked with fixed, reviewable tasks before changing scoring, duplicate handling, or config behavior.

The goal is not to prove that every recommendation is perfect. The goal is to catch obvious regressions:

- relevant skills disappear from the top 3
- banned skills appear in recommendations
- pinned skills are not kept in the candidate pool
- strong duplicates are not moved to `skipped`
- machine-readable JSON shape changes without intent

## Fixture Format

Use `examples/eval-fixtures/tasks.json` as the lightweight fixture format:

```json
[
  {
    "name": "react-vite-build",
    "task": "fix React/Vite build error",
    "project": "tests/fixtures/projects/react-vite",
    "top": 3,
    "expectedAny": [
      "debugging-and-error-recovery",
      "browser-testing-with-devtools"
    ],
    "mustNotInclude": [
      "outdated-react-skill"
    ]
  }
]
```

Fields:

- `name`: stable fixture identifier
- `task`: task text passed to `skill-compass rank`
- `project`: project path used for project tag detection
- `top`: recommendation count
- `expectedAny`: at least one of these skills should appear in `recommended`
- `mustNotInclude`: these skills must not appear in `recommended`

## Manual Eval Loop

Build first:

```bash
npm run build
```

Run one fixture manually:

```bash
node dist/cli/index.js rank --task "fix React/Vite build error" --project tests/fixtures/projects/react-vite --top 3 --json
```

Review:

- `recommended[].name`
- `recommended[].reasons`
- `recommended[].breakdown`
- `skipped[]`
- `warnings[]`

## When To Add Fixtures

Add or update fixtures when:

- adding new task categories
- changing scoring weights
- changing duplicate handling
- adding new project detection tags
- changing config merge behavior

Keep fixtures small and deterministic. Prefer 5-10 high-signal tasks over a large noisy benchmark.
