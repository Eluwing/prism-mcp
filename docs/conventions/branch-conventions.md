# Branch Conventions

This document defines the branch naming style for Prism MCP so humans and agents can create consistent branches.

## Codex Note

When Codex creates branches in this repository, prefer the Codex app default branch prefix unless the user asks for a different branch name.

Default Codex branch prefix:

```txt
codex/
```

For human-created branches or explicit user requests, use the conventions below.

## GitFlow Style

Use a GitFlow-style prefix followed by a short kebab-case description:

```txt
<type>/<short-topic>
```

Examples:

```txt
feature/mcp-tool-contracts
feature/nuxt-preview-app
feature/template-registry
fix/render-store-paths
refactor/template-schemas
docs/mcp-apps-strategy
chore/workspace-setup
release/0.1.0
```

## Recommended Rules

- Write branch names in English.
- Use lowercase letters, numbers, and hyphens only.
- Keep the branch name short and descriptive.
- Prefer one logical change per branch.
- Make the branch name reflect the area being changed when possible.
- Prefer `feature/`, `fix/`, `hotfix/`, `release/`, `docs/`, `refactor/`, `chore/`, or `test/`.
- If the team uses ticket numbers, place them after the prefix, such as `feature/ABC-123-add-render-store`.

## Suggested Patterns

- `feature/<topic>` for new user-facing work.
- `fix/<topic>` for bug fixes.
- `refactor/<topic>` for structure changes without behavior changes.
- `docs/<topic>` for documentation-only work.
- `chore/<topic>` for maintenance, cleanup, or tooling.
- `test/<topic>` for test-only work.
- `hotfix/<topic>` for urgent production fixes.

## Avoid

- Branch names with spaces.
- Branch names with uppercase letters.
- Very long branch names that repeat the whole task description.
- Reusing a branch for unrelated work.
- Mixing multiple unrelated areas into one branch name.
- Custom prefixes that are not understood by the team.

## Practical Rule

If the task is small and focused, keep the branch name specific.
If the task is broad, use the main area plus a short topic.
If the branch will be shared or reviewed, make the name easy to scan in `git branch` and PR lists.
If the work maps cleanly to a common Git workflow type, use that type as the prefix.

