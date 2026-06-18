# CI JSON Example

Agents and scripts should use `--json` because it is stable and parseable.

```bash
skill-compass rank \
  --task "fix failing browser test" \
  --project . \
  --top 3 \
  --json
```

Example Node.js usage:

```js
import { execFileSync } from "node:child_process";

const output = execFileSync("skill-compass", [
  "rank",
  "--task",
  "fix failing browser test",
  "--project",
  ".",
  "--top",
  "3",
  "--json"
], { encoding: "utf8" });

const result = JSON.parse(output);

if (result.error) {
  throw new Error(result.error.message);
}

for (const skill of result.recommended) {
  console.log(`${skill.name}: ${skill.score}`);
}
```

