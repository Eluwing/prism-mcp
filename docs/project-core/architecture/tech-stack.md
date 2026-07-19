# Technology Stack

## Decision

Use Nuxt as the web foundation and build the rest of the MVP around TypeScript, official MCP packages, strict schemas, a Claude-visible preview surface, local storage, and browser-based export designed for later media expansion.

## Recommended MVP Stack

```text
Runtime / Language:
  TypeScript
  Node.js

Package manager:
  npm workspaces

MCP:
  @modelcontextprotocol/sdk
  @modelcontextprotocol/ext-apps

Validation:
  Zod

Web:
  Nuxt
  Vue
  Tailwind CSS

Charts:
  ECharts
  vue-echarts

Storage:
  Local filesystem first

Export:
  Playwright for PNG/PDF
  FFmpeg later for MP4

Testing:
  Vitest
  Playwright for visual/export tests

Code quality:
  ESLint
  Prettier
```

## Why This Stack

### TypeScript and Node.js

The MCP ecosystem and the web app can share one language, one package manager, and shared types across packages.

### npm Workspaces

The project is still small enough that npm workspaces are enough. Turborepo can be added later if build orchestration becomes painful.

### MCP SDK and MCP Apps Extension

Use:

- `@modelcontextprotocol/sdk` for MCP server tools, resources, and stdio/http transport
- `@modelcontextprotocol/ext-apps` for MCP Apps UI resources and iframe communication patterns

The project should not be only a plain text MCP server. It should be MCP Apps-compatible from the start.

Nuxt note:

- `@modelcontextprotocol/sdk` is used by the MCP server package and is independent of Nuxt.
- `@modelcontextprotocol/ext-apps` has framework-agnostic core APIs and Vue starter examples.
- Do not use React-specific helpers such as `@modelcontextprotocol/ext-apps/react` in the Nuxt app.

### Zod

Agent-provided data must be treated as untrusted. Template inputs should be strict, validated, and easy to describe back to agents.

Each template should own its schema.

### ECharts

Use ECharts as the first charting library because it is strong for dashboard-style graphics, tooltips, legends, zooming, and varied chart types.

Use `vue-echarts` for Vue/Nuxt integration where it fits.

### Tailwind CSS

Tailwind CSS is a practical fit for fast template UI development. Theme tokens should still be centralized so templates do not drift into one-off styling.

### Local Filesystem Store

Start with local storage:

```text
.renders/
  {renderId}/
    input.json
    meta.json
    state.json
```

Move to SQLite, S3, R2, or another object store only when search, persistence, sharing, or cleanup requirements justify it.

### Preview-First Export Pipeline

The browser preview should be the source of truth.

PNG and PDF export should later use Playwright by rendering the same preview page that users see and capturing it. This keeps browser preview, MCP Apps UI, and exports aligned.

MP4 is not part of the MVP. If added later, it should be produced from the same preview timeline or frame pipeline rather than from a separate rendering path.

## Planned Package Responsibilities

```text
packages/
  graphic-core/
    template registry
    Zod schemas
    shared render types
    themes

  mcp-server/
    MCP tool registration
    MCP Apps resources
    local render store
    export orchestration

  web-app/
    Nuxt preview app
    template gallery
    render pages
    shared Vue visual components
    export-ready preview surfaces
```

## Future Options

Consider later:

- Vega-Lite for declarative chart specs
- SQLite for local render indexing
- S3/R2 for hosted render storage
- Satori/Resvg for SVG-oriented exports
- FFmpeg for MP4 export pipelines
- Turborepo for build orchestration
- Storybook or Ladle for visual template development
- Cloudflare Dynamic Workers for AI-generated UI sandboxing

## Dynamic Workers Position

Cloudflare Dynamic Workers are not part of the MVP stack.

They should be revisited later for a separate `generated_ui` mode where AI-generated Vue/SFC code, generated UI code, or user-provided template code must be executed in an isolated sandbox.

The fixed-template path should not depend on Dynamic Workers.
