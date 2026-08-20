# Graphic Template MCP Apps Design

## Goal

Build an MCP Apps-compatible system that lets Claude and other agents turn structured data into shareable visual UI.

This is not primarily a PNG generator. The main product is a template-based web visualization system that can render inside supported chat clients and also provide fallback preview URLs or image snapshots.

## Product Positioning

Prism MCP converts data into visual screens.

The agent handles:

- Data analysis
- Summarization
- Insight generation
- Template selection
- Data mapping

Prism MCP handles:

- Template discovery
- Input schema validation
- Data binding
- Interactive UI rendering
- Preview URL generation
- Optional image/PDF/SVG export

## Key Decision

The project should target MCP Apps first, not only plain MCP tool results.

MCP Apps allow tools to declare UI resources with `ui://` URIs. Supported clients can fetch those resources and render them inline in a sandboxed iframe. This lets dashboards, forms, charts, and other interactive UIs appear directly inside the conversation.

## Claude Client Support Summary

Current design assumption:

- Claude.ai: supports MCP Apps inline UI
- Claude Desktop: supports MCP Apps inline UI
- Claude Code: supports MCP servers strongly, but inline MCP Apps UI support is not the primary target and should not be assumed

Therefore, every render result should support both:

- MCP Apps UI: `ui://render/{renderId}`
- Fallback preview: `http://localhost:3000/renders/{renderId}`

Optional fallback:

- PNG snapshot for clients that can show images but not interactive UI
- `structuredContent` for machine-readable render metadata

## MVP Architecture

```text
Claude Desktop / Claude.ai
  -> MCP tool call
Prism MCP server
  -> validate input
  -> create render record
  -> return ui:// resource + fallback URL
MCP Apps UI resource
  -> interactive iframe UI in supported clients
Nuxt preview app
  -> browser fallback
```

Suggested repository structure:

```text
packages/
  graphic-core/
    templates/
    schemas/
    renderers/
    themes/
  mcp-server/
    tools/
    resources/
    index.ts
  web-app/
    app/
    components/
    preview/
```

## Initial MCP Tools

Start with three tools:

- `list_templates`
- `describe_template`
- `render_graphic`

Later tools:

- `get_render_status`
- `export_render`
- `validate_data`
- `list_renders`
- `delete_render`
- `update_render`

## Initial Templates

Start with three templates:

- `kpi_card`
- `bar_chart_report`
- `executive_summary_dashboard`

Each template should define:

- Template id
- Title
- Description
- Required data schema
- Optional data schema
- Good use cases
- Bad use cases
- Sample data
- Supported outputs

## Render Surface

Rendered templates are panels inserted into a conversation, not full app screens. The
shared shell is the Focus Panel: a deep-lapis surface with an 8px brand rail on the
left, a header frame, and dividers between regions. It sizes to its content instead of
filling the viewport, and the document around it stays transparent so the host supplies
the page background.

Ownership:

| Concern | Location |
| --- | --- |
| Shell structure | `packages/web-app/shared/components/ui/focus-panel-shell.vue` |
| Color, type, and control tokens | `packages/web-app/shared/styles/focus-panel.css` |
| Canvas-side palette (ECharts) | `packages/web-app/shared/lib/focus-panel-palette.ts` |
| Template composition | `packages/web-app/features/<template>/components/` |

Rules that keep the two surfaces from drifting:

- The MCP Apps iframe and the Nuxt browser fallback render the same template
  component. Neither owns a private layout.
- `focus-panel.css` is plain CSS, not Tailwind: the iframe bundle has no Tailwind
  pipeline, so shared styles must work in both builds. Tailwind stays available for
  page frames around the panel on the Nuxt side.
- Canvas renderers read colors from the same CSS variables through
  `resolveFocusPanelPalette()` rather than redeclaring hex values.
- Type is self-hosted. Montserrat ships as the Google Fonts `latin` subset under
  `shared/styles/fonts/`, inlined as a `data:` URI by the single-file bundle, so the
  iframe never needs a font request. CJK text falls back to the platform stack; a
  subset CJK face is too large to inline.
- Template-specific spacing overrides go through the shell's CSS variables
  (`--focus-panel-header-padding`, `--focus-panel-title-size`), not new props.

## Render Result Shape

The render tool should return text, structured content, and MCP Apps metadata.

Conceptual result:

```json
{
  "content": [
    {
      "type": "text",
      "text": "Rendered KPI Card. Open the interactive preview at http://localhost:3000/renders/abc123"
    }
  ],
  "structuredContent": {
    "type": "graphic_render",
    "renderId": "abc123",
    "template": "kpi_card",
    "uiResourceUri": "ui://render/abc123",
    "fallbackUrl": "http://localhost:3000/renders/abc123",
    "title": "KPI Card"
  }
}
```

The tool definition should also include MCP Apps UI metadata pointing to a `ui://` resource where supported.

## Local Render Store

Use local storage first:

```text
.renders/
  abc123/
    input.json
    meta.json
    state.json
```

Later this can be moved to S3, R2, a database, or another object store.

## Security Notes

All external agent data must be treated as untrusted.

Required checks:

- Validate all tool inputs with Zod or JSON Schema
- Escape or sanitize user-provided text
- Avoid arbitrary JavaScript execution from user data
- Prevent path traversal
- Limit payload size
- Add render timeouts
- Avoid storing sensitive data by default
- Keep MCP stdout clean when using stdio transport

## MVP Build Order

1. Create TypeScript workspace
2. Add `graphic-core` template registry and schemas
3. Add MCP server with stdio transport
4. Implement `list_templates`, `describe_template`, and `render_graphic`
5. Add local render store
6. Add MCP Apps `ui://` resource support
7. Add Nuxt fallback preview app
8. Add PNG snapshot export

## Design Principle

Primary output should be interactive UI.

Secondary outputs should be preview URLs, PNG, SVG, and PDF.

This keeps the project focused on the core idea: data becomes a usable visual screen, not just a static image.
