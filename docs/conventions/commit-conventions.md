# Commit Conventions

This document defines the commit message style for Prism MCP so both humans and agents can write consistent commits.

When an agent is asked to create or rewrite a commit, it should follow this document by default.

## Default Format

Use Conventional Commits with a required body:

```txt
type(scope): short summary

- what changed
- why it changed
- any follow-up or boundary notes
```

Examples:

```txt
feat(mcp): add render_graphic tool

- register the initial render_graphic MCP tool
- validate template inputs before writing render records
- keep export support out of the v1 path

docs(architecture): document Nuxt stack

- switch the web renderer plan from Next.js to Nuxt
- note that React-specific MCP Apps helpers are not used
- keep MCP server packages unchanged
```

## Recommended Rules

- Write commit messages in English.
- Keep the subject short and specific.
- Use present tense and imperative mood.
- Prefer one logical change per commit.
- Always include a body, even for small changes.
- Keep the body to 2-5 short bullet points.
- Mention breaking changes explicitly with `!` or a body note.

## Allowed Types

- `feat`: new feature or user-visible improvement
- `fix`: bug fix
- `refactor`: structural change without behavior change
- `ui`: visual or layout-only change
- `chore`: maintenance, cleanup, or non-product work
- `docs`: documentation only
- `test`: tests added or updated
- `build`: build, packaging, or dependency setup
- `perf`: performance improvement

## Suggested Scopes

Use small scopes that make the area of change obvious:

- `mcp`
- `apps`
- `core`
- `templates`
- `render`
- `store`
- `web`
- `nuxt`
- `theme`
- `docs`
- `build`

## Body Required

Add a body for every commit. The body should:

- explain what changed
- explain why it changed
- mention any follow-up work or boundary notes when relevant

## Agent Checklist

Before committing, the agent should confirm:

- the commit contains only the intended change
- the message uses `type(scope): subject`
- the subject is specific and not vague
- the body is present for every commit
- the body captures the important details
- the message reflects the actual files changed
- the final commit message follows this document's format exactly

