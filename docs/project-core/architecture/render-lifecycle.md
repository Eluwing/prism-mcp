# Render Lifecycle

## Goal

Define what happens when an agent calls `render_graphic`.

## Lifecycle

```text
1. Receive tool input
2. Resolve template
3. Validate data against template schema
4. Create renderId
5. Store render input and metadata
6. Mark render as ready
7. Return MCP Apps UI resource URI
8. Return fallback preview URL
9. Optional later: generate PNG/PDF/SVG export
```

## MVP Behavior

`render_graphic` is synchronous in v1.

If validation and storage succeed, the render result is immediately `ready`.

The MVP does not require:

- async job processing
- status polling
- export generation
- background queue
- Dynamic Workers execution

## Render States

Initial states:

- `ready`: render data is stored and can be displayed
- `error`: input failed validation or rendering failed

Future states:

- `pending`: async render job has been created
- `rendering`: export or preview generation is running
- `exported`: export artifact is available

## Render Id

`renderId` should be opaque and URL-safe.

Example:

```text
rnd_abc123
```

Do not expose filesystem paths as render ids.

## Local Store Shape

Start with local filesystem storage:

```text
.renders/
  {renderId}/
    input.json
    meta.json
    state.json
```

## Returned References

Every render should return both:

```text
ui://render/{renderId}
http://localhost:3000/renders/{renderId}
```

The `ui://` URI is for MCP Apps-capable clients. The HTTP URL is a browser fallback.

The v1 response should include:

```json
{
  "status": "ready",
  "output": "webpage"
}
```

## Export Position

Export should be layered after preview rendering works.

```text
stored render data
  -> Nuxt render page
  -> Playwright screenshot/PDF
  -> stored export artifact
```

## Future Async Position

Async rendering can be added without Dynamic Workers.

Future flow:

```text
render_graphic
  -> create renderId
  -> status: pending
iframe or preview page
  -> polls or subscribes
renderer
  -> status: ready
```

Dynamic Workers should only enter the lifecycle when the system supports generated UI code or user-provided template code.

## Package Boundaries

- `graphic-core`: template registry, schemas, shared render types
- `mcp-server`: tool handling, validation orchestration, render storage, `ui://` resources
- `web-app`: Nuxt browser preview and reusable Vue visual components
