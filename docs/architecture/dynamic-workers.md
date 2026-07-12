# Dynamic Workers Strategy

## Goal

Document how Cloudflare Dynamic Workers could be used in a later phase to run AI-generated UI code safely.

This is not part of the first MVP. It is a future architecture option for dynamic templates, generated UI, and template marketplaces.

## Concept

Dynamic Workers can execute code supplied at runtime in a secure, sandboxed Worker environment.

For Prism MCP, this means a future flow could look like:

```text
AI
  -> generates Vue/SFC or UI code
Prism MCP
  -> validates policy
  -> restricts imports and capabilities
  -> bundles code
  -> sends code to Dynamic Worker
Dynamic Worker
  -> renderToString()
  -> returns HTML
MCP Apps iframe / browser preview
  -> displays generated UI
```

## Important Distinction

Dynamic Workers are not required for async UI display.

Async display can be implemented with:

```text
renderId
pending / ready / error state
iframe polling or SSE
fallback preview URL
```

The main value of Dynamic Workers is isolated execution of dynamic or untrusted code, especially AI-generated Vue/SFC code, generated UI code, or user-uploaded template code.

## MVP Position

Do not use AI-generated UI code in the first MVP.

MVP should use:

```text
agent selects template id
agent provides structured data
Prism MCP validates schema
known template renders UI
```

This keeps the initial product predictable, safe, and easier to design.

## Future Mode: `generated_ui`

A later phase can introduce a separate render mode:

```json
{
  "mode": "generated_ui",
  "source": {
    "language": "tsx",
    "code": "export default { props: ['data'], template: '...' }"
  },
  "data": {}
}
```

This mode must be separate from the normal template mode.

Do not let arbitrary generated UI code enter the fixed-template rendering path.

## Safety Requirements

Before accepting AI-generated UI code:

- Restrict allowed imports
- Block `eval` and dynamic code loading
- Block or tightly control outbound network access
- Set CPU and runtime limits
- Set maximum bundle size
- Set maximum HTML output size
- Validate data separately from code
- Sanitize rendered HTML where needed
- Log execution metadata without leaking sensitive data
- Keep generated code out of stdout in stdio MCP mode

## Cloudflare-Specific Notes

Dynamic Workers are created through a Worker Loader binding.

Two loading modes matter:

- `load(code)`: one-time execution
- `get(id, callback)`: reusable Worker by stable id

For generated templates, prefer `get(id)` with a stable code hash or template id to avoid repeated creation and improve warm reuse.

Network access should default to blocked for generated UI code.

Conceptual policy:

```text
globalOutbound: null
```

## Potential Architecture

```text
packages/
  generated-ui/
    policy/
    bundler/
    runtime-contracts/

  dynamic-worker-renderer/
    worker-loader/
    ssr-entrypoint/
```

This should remain separate from `graphic-core` until the fixed-template MVP is stable.

## When To Revisit

Revisit Dynamic Workers after:

- MCP Apps fixed-template UI works
- Browser fallback preview works
- Render lifecycle supports `pending`, `ready`, and `error`
- Hosted remote MCP is being considered
- There is a clear need for AI-generated custom UI

## Non-Goals For MVP

- No arbitrary generated UI code execution
- No user-uploaded templates
- No template marketplace
- No Cloudflare-only runtime dependency
- No generated code stored as the primary render artifact
