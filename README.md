# Prism MCP

Prism MCP is an experimental Graphic Template MCP for turning structured data into shareable visual UI.

The core idea:

> Turn data into visual screens, not just generated images.

## What This Project Is

Prism MCP is designed for agents like Claude to:

1. Analyze or summarize data.
2. Choose an appropriate visual template.
3. Call an MCP tool with structured data.
4. Receive an interactive UI render, preview URL, or exportable visual result.

The primary target is MCP Apps, so supported clients can render interactive UI directly inside the conversation. Browser preview URLs and static image snapshots should remain available as fallbacks.

## Current Direction

Initial target clients:

- Claude.ai and Claude Desktop for MCP Apps inline UI
- Claude Code and other MCP clients through fallback outputs

Initial tools:

- `list_templates`
- `describe_template`
- `render_graphic`

Initial templates:

- `kpi_card`
- `bar_chart_report`
- `executive_summary_dashboard`

## Planned Architecture

```text
packages/
  graphic-core/
  mcp-server/
  web-app/
```

Responsibilities:

- `graphic-core`: template registry, schemas, validation, shared render types
- `mcp-server`: MCP tools, MCP Apps resources, local render store
- `web-app`: browser preview and development UI

## Documentation

Start here:

- [PROJECT.md](PROJECT.md) - short project entry point
- [docs/project-core/README.md](docs/project-core/README.md) - shared core design docs
- [docs/bar-chart-race/README.md](docs/bar-chart-race/README.md) - demo-specific docs
- [docs/project-core/architecture/](docs/project-core/architecture/) - architecture notes
- [docs/project-core/specs/](docs/project-core/specs/) - MCP tool and template specs
- [docs/project-core/architecture/dynamic-workers.md](docs/project-core/architecture/dynamic-workers.md) - future AI-generated UI sandbox strategy
- [docs/conventions/style-conventions.md](docs/conventions/style-conventions.md) - style value ownership conventions
- [docs/conventions/ui-component-guidelines.md](docs/conventions/ui-component-guidelines.md) - Nuxt/Vue component guidelines
- [docs/conventions/branch-conventions.md](docs/conventions/branch-conventions.md) - branch naming conventions
- [docs/conventions/commit-conventions.md](docs/conventions/commit-conventions.md) - commit message conventions
- [docs/conventions/pr-conventions.md](docs/conventions/pr-conventions.md) - pull request conventions
- [.agents/context/graphic-template-mcp.md](.agents/context/graphic-template-mcp.md) - short AI-agent context

## Status

The bar chart race demo currently supports validated `render_graphic` input, an inline MCP App preview, and local MCPB packaging for Claude Desktop.

Create an installable development bundle:

```bash
npm run pack:mcpb
```

See [docs/bar-chart-race/mcpb-distribution.md](docs/bar-chart-race/mcpb-distribution.md) for installation and testing details.
