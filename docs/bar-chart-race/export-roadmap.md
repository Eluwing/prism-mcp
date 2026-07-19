# Export Roadmap

## Goal

Define how the preview-first demo can later expand into media export without changing the core rendering model.

## Current Position

For the demo:

- build preview first
- keep the export contract open
- do not require export implementation yet

## Expansion Order

Recommended order:

1. `webpage` preview
2. `png` export
3. `pdf` export
4. `mp4` export

That order keeps the shortest path from working preview to useful shareable artifacts.

## PNG and PDF

PNG and PDF should be generated from the same preview page that Claude and humans see.

Recommended mechanism:

- open the preview URL in Playwright
- wait for the chart to finish rendering
- capture a screenshot for PNG
- print the page to PDF when needed

This keeps export output aligned with the visible preview.

## MP4

MP4 should be treated as a later media pipeline.

The likely path is:

- sample the preview timeline or animation frames
- capture a frame sequence
- encode frames to MP4 with FFmpeg or an equivalent encoder

MP4 is not part of the first demo implementation.

## Shared Design Requirement

Export should not introduce a separate rendering stack.

The preview page should remain the canonical source:

```text
template input
  -> preview page
  -> screenshot / print / frame capture
  -> media artifact
```

## Future MCP Tools

When export is implemented, the MCP layer can add:

- `export_render`
- `get_render_status`
- maybe `list_renders`

The preview contract should not need to change drastically when those tools arrive.

