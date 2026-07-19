# Preview Flow

## Goal

Describe how the preview should behave from Claude request to visible render.

## Flow

```text
1. Claude receives structured time-series ranking data
2. Claude calls render_graphic
3. MCP validates the template payload
4. MCP stores the normalized render record locally
5. MCP returns a Claude-visible UI resource and a browser fallback URL
6. Claude shows the preview inline when supported
7. The same render can open in a browser for debugging or sharing
```

## Preview Priority

The inline preview is the primary target.

The browser URL exists so the same render can be inspected outside Claude and later captured by Playwright.

## Local Storage Shape

The preview flow should persist render state locally first:

```text
.renders/
  {renderId}/
    input.json
    meta.json
    state.json
```

Suggested contents:

- `input.json`: normalized template input
- `meta.json`: template id, title, timestamps, output mode
- `state.json`: render status and any derived preview metadata

## Browser Fallback

The browser fallback should render the same data as the inline preview.

That keeps debugging simple and prevents the Claude preview and the browser preview from drifting apart.

## Re-render Expectations

The preview flow should be deterministic for the same input.

If a rerender happens, it should produce a new render record rather than mutating old outputs silently.

## Future Expansion

Once preview is stable, the same flow can support:

- PNG export from the preview page
- PDF export from the preview page
- MP4 generation from frame extraction or timeline capture

The preview page should be treated as the shared rendering surface for all of those later paths.

