---
name: skill-compass-companion
description: Use Skill Compass to pick a small, relevant set of local skills for the current task.
tags: [agent, skills, routing, codex]
---

# Skill Compass Companion

Use this companion when the user asks for work that may benefit from local skills, especially when the machine has many installed skills or duplicate skill roots.

## When To Call Skill Compass

Call Skill Compass before loading skill bodies when:

- the task could match multiple skills
- the user asks for project-specific skill routing
- installed skills overlap or duplicate each other
- you need an auditable reason for choosing one skill over another

Recommended command:

```bash
skill-compass rank --task "<user task>" --project . --json
```

If the project is outside the current directory, pass the project path explicitly:

```bash
skill-compass rank --task "<user task>" --project "<project path>" --json
```

## How To Use The Result

- Read `recommended` first and load only the top 1-3 relevant skill files.
- Use `reasons` and `breakdown` to explain why a skill was chosen.
- Respect `skipped` entries, especially `banned by config`, `strong duplicate`, and `below relevance threshold`.
- Treat `warnings` as routing context, not fatal errors.
- If `recommended` is empty, continue with normal task handling and mention that Skill Compass found no relevant skill.

## Guardrails

- Do not automatically edit `AGENTS.md`, `CLAUDE.md`, or other agent instruction files.
- Do not put every installed skill into context.
- Do not scan plugin cache unless the user configured it or explicitly asks for it.
- Do not delete, merge, or rewrite skill files.
- Do not call an LLM or embedding service for ranking; Skill Compass is local-first and rule-based.
