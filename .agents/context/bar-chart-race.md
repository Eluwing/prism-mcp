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

## Render Surface

The inline render is a Focus Panel, not a full-screen app: see the Render Surface
section in `docs/project-core/architecture/mcp-apps-design.md` for where the shell,
tokens, and palette live and which rules keep the iframe and the browser fallback
identical.

Two things are deliberate rather than unfinished:

- `theme` accepts `default` and `dark` but both render the dark panel. The light shell
  has no color mapping yet.
- Bar colors run on two axes: rank drives a brightness ladder, and `highlightLabel`
  overrides it with the single brand cyan slot. Do not add a second accent color.
- `renderVersion` keys the panel, so it must count renders requested, not notifications
  received. `toolinput` and `toolresult` both carry the same payload for one call; only
  a changed payload may bump it, or the panel remounts and loses playback state.
- Frame count is the caller's decision, so frame duration must not be a constant or a
  playthrough lasts anywhere from seconds to minutes. The panel derives the base from a
  target playthrough (90s by default, or the caller's `durationSeconds`) and clamps it.
  `resolvePlaybackPacing` lives in graphic-core because the server reports the applied
  pacing and the renderer plays it — they must not compute it separately. The renderer's
  rank reorder animation reads `MIN_FRAME_DURATION_MS`, the same constant the clamp floors
  on, since that duration is what makes the floor the floor.
- `content` carries a prose summary first and the serialized payload second. Do not drop
  the JSON block: hosts that omit `structuredContent` parse it.
- Playback speed is a divisor on `playbackMs`, not a second timer. Keep `playbackMs`
  as the untouched base (multiplying into it loses the original on the way back to
  `1×`), and leave the 30fps redraw throttle fixed at every speed. See
  `features/bar-chart-race/lib/playback-speed.ts`.

## Notes For Next Agent

- Keep the template input schema strict.
- Keep validation and render storage explicit.
- Preserve the fallback browser URL.
- Treat the demo as a scoped prototype, not the final general-purpose product.
