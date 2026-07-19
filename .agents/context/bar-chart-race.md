# Bar Chart Race Context

This is a short context note for future AI agents working on the bar chart race demo in this repository.

## Demo Goal

The demo is a preview-first bar chart race workflow for Prism MCP.

The purpose is to take structured time-series ranking data, validate it, and show it in a Claude-visible preview surface first. Media export is a later layer.

## Current Scope

Focus on:

- a single `bar_chart_race` template
- structured JSON input
- preview inside the MCP Apps-compatible surface
- browser fallback URL
- later export expansion to PNG, PDF, and MP4

Do not start with:

- raw CSV parsing
- arbitrary generated UI code
- a general chart builder
- MP4 generation in the first pass

## Important Docs

- `docs/bar-chart-race/README.md`
- `docs/bar-chart-race/overview.md`
- `docs/bar-chart-race/mcp-contract.md`
- `docs/bar-chart-race/preview-flow.md`
- `docs/bar-chart-race/export-roadmap.md`

## Working Principle

The preview page is the source of truth.

Export should reuse the same preview surface later instead of introducing a separate rendering path.

## Notes For Next Agent

- Keep the template input schema strict.
- Keep validation and render storage explicit.
- Preserve the fallback browser URL.
- Treat the demo as a scoped prototype, not the final general-purpose product.
