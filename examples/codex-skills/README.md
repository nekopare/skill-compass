# Codex Skills Example

This example uses the default local skill roots:

```text
~/.codex/skills
~/.agents/skills
```

Initialize config:

```bash
skill-compass config init --global
```

Scan:

```bash
skill-compass scan
```

Rank a task:

```bash
skill-compass rank --task "review this TypeScript API change" --project . --top 3
```

Explain the ranking:

```bash
skill-compass explain --task "review this TypeScript API change" --project .
```

To include plugin cache explicitly:

```bash
skill-compass scan --include-cache
```

Plugin cache is intentionally opt-in because it often contains duplicates, mirrors, and multiple versions.

