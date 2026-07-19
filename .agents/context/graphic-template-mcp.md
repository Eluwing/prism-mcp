# Graphic Template MCP Context

This is a short context note for future AI agents working in this repository.

## Project

The project is Prism MCP, a Graphic Template MCP that turns structured analysis data into shareable visual UI.

The important product direction is:

> Data should become a visual screen, not only a generated image.

## Current Decision

Target MCP Apps first.

Claude.ai and Claude Desktop are expected to support inline MCP Apps UI. Claude Code should be treated as a plain MCP/fallback client unless verified otherwise.

Design render outputs with both:

- `ui://render/{renderId}` for MCP Apps-capable clients
- `http://localhost:3000/renders/{renderId}` as a fallback preview URL

## MVP Tools

- `list_templates`
- `describe_template`
- `render_graphic`

Tool contract lives in `docs/project-core/specs/mcp-tools.md`.

## MVP Templates

- `kpi_card`
- `bar_chart_report`
- `executive_summary_dashboard`

Template contract lives in `docs/project-core/specs/templates.md`.

`executive_summary_dashboard` v1 is intentionally narrow:

- exactly 3 KPIs
- exactly 1 summary
- exactly 1 chart
- 1 to 3 recommendations

## Preferred Architecture

```text
packages/
  graphic-core/
  mcp-server/
  web-app/
```

## Selected Stack

- Nuxt
- Vue
- TypeScript and Node.js
- npm workspaces
- `@modelcontextprotocol/sdk`
- `@modelcontextprotocol/ext-apps`
- Zod
- ECharts
- vue-echarts
- Tailwind CSS
- Local filesystem render store
- Playwright for PNG/PDF export
- Vitest

Shared project docs live under `docs/project-core/`.
Demo-specific docs for the bar chart race prototype live under `docs/bar-chart-race/`.
For the current demo, also read `docs/bar-chart-race/README.md`.

## Distribution Direction

Start with local developer distribution:

- GitHub repository
- npm package
- Claude Desktop config snippet
- local stdio MCP server

Then add project/team sharing through `.mcp.json`.

For broad public sharing, move to a hosted remote HTTP MCP server with hosted preview URLs and storage. Do not rely on `localhost` for broad sharing.

## Render MVP

`render_graphic` v1 is synchronous.

- `output`: only `webpage`
- `theme`: `default` or `dark`
- omitted `theme`: defaults to `default`
- omitted `output`: defaults to `webpage`
- result status: immediately `ready` after validation and storage
- export/status polling: later

MCP tool results:

- Always include human-readable `content`.
- Successful render results include `structuredContent` matching `GraphicRenderResult`.
- Errors use `isError: true`.
- Error `structuredContent` follows `GraphicToolError`.
- Error codes: `UNKNOWN_TEMPLATE`, `VALIDATION_ERROR`, `UNSUPPORTED_OUTPUT`, `UNSUPPORTED_THEME`, `RENDER_STORE_ERROR`, `INTERNAL_ERROR`.

## Validation Defaults

- Trim strings before validation.
- Reject empty strings after trimming.
- Reject unknown fields.
- Reject `null`; optional fields should be omitted.
- Reject duplicate labels within the same chart/category collection.
- Preserve input order.
- Require finite numbers for chart/category/trend values.
- Reject `NaN` and `Infinity`.
- Allow negative chart/category/trend values in v1.
- Use `displayValue` for display when present; otherwise format numeric `value` with `unit`.

## Dynamic Workers Direction

Cloudflare Dynamic Workers are a future option for AI-generated UI sandboxing.

Do not use them in the MVP.

Use them later only for a separate `generated_ui` mode where AI-generated Vue/SFC code, generated UI code, or user-provided template code is validated, bundled, executed in a sandbox, and rendered to HTML for MCP Apps iframe/browser display.

Dynamic Workers are not needed just to make async rendering work.

## Key Docs

- `docs/project-core/README.md`
- `docs/project-core/architecture/mcp-apps-design.md`
- `docs/project-core/architecture/tech-stack.md`
- `docs/project-core/architecture/distribution.md`
- `docs/project-core/architecture/dynamic-workers.md`
- `docs/project-core/architecture/nuxt-directory-structure.md`
- `docs/project-core/architecture/render-lifecycle.md`
- `docs/project-core/architecture/security.md`
- `docs/project-core/specs/mcp-tools.md`
- `docs/project-core/specs/templates.md`
- `docs/conventions/style-conventions.md`
- `docs/conventions/ui-component-guidelines.md`
- `docs/conventions/branch-conventions.md`
- `docs/conventions/commit-conventions.md`
- `docs/conventions/pr-conventions.md`

## Notes For Next Agent

- Do not start by building only a PNG generator.
- Keep template input schemas strict.
- Return structured metadata from MCP tools.
- Keep a browser preview fallback even if MCP Apps inline UI works.
- Treat all incoming data from agents as untrusted.
