# Bar Chart Race Demo Overview

## Purpose

This demo defines a preview-first bar chart race workflow for Claude-facing MCP usage.

The goal is to take structured time-series ranking data, validate it, and show it as a live preview inside Claude-compatible UI surfaces. Export to media formats is a later layer, not the initial demo scope.

## Demo Scope

In scope for the demo:

- Claude or Claude Code provides structured data
- MCP validates the payload and resolves a template
- A preview surface renders the chart race state
- A browser fallback URL is available
- The same preview page can later become the source for PNG, PDF, and MP4 exports

Out of scope for the demo:

- Raw CSV parsing in the first implementation
- Fully generic chart authoring
- Dynamic UI code execution
- Production-scale remote hosting
- MP4 generation in the first pass

## Product Shape

The demo should feel like this:

```text
Claude
  -> render_graphic
  -> validated render record
  -> preview UI
  -> optional browser fallback
```

The preview is the primary experience.

Export is a follow-on capability built from the same preview source, not a separate rendering system.

## Recommended Starting Template

Use one dedicated template first:

- `bar_chart_race`

The template should accept normalized series data with a timestamp axis, a ranked item label, and a numeric value axis.

## Demo Success Criteria

The demo is successful if:

- Claude can request a bar chart race render with structured data
- The payload is validated before rendering
- The preview is visible inside the MCP Apps-compatible surface
- A browser URL can open the same render
- The design leaves a clear path to PNG, PDF, and MP4 export later

