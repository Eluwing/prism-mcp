# Security Notes

## Goal

Prism MCP receives data from agents and renders it into UI. All incoming data must be treated as untrusted.

## Required Controls

Validate inputs:

- Validate all MCP tool arguments.
- Validate template data with Zod or JSON Schema.
- Reject unknown templates.
- Reject unknown fields in template data.
- Reject `null`; optional fields should be omitted instead.
- Reject empty strings after trimming.
- Reject invalid output formats.
- Reject string values in chart calculation fields; use `displayValue` for formatted labels.
- Reject invalid reference fields, such as `highlightLabel` values that do not match a category label.
- Reject duplicate labels inside the same chart/category collection.
- Reject non-finite numbers such as `NaN` and `Infinity`.

Limit payloads:

- Set a maximum JSON payload size.
- Set limits for series length, label length, markdown length, and number of cards/items.
- Enforce template-specific string length limits from `docs/specs/templates.md`.
- Enforce template-specific array length limits from `docs/specs/templates.md`.
- Enforce template-specific numeric range limits from `docs/specs/templates.md`.
- Treat current string limits as MVP guardrails that can be tuned after UI testing.
- Treat current array limits as MVP guardrails that can be tuned after UI testing.
- Treat current numeric range limits as MVP guardrails that can be tuned after UI testing.

Prevent injection:

- Escape user-provided text in UI.
- Do not execute user-provided JavaScript.
- Avoid rendering raw HTML from tool input.
- Sanitize markdown if markdown support is added.

Protect filesystem:

- Do not use user input as a raw file path.
- Keep render ids opaque.
- Prevent path traversal.
- Store render artifacts only under `.renders/`.

Stdio safety:

- Do not write logs to stdout in stdio MCP mode.
- Use stderr or file logs.

Runtime safety:

- Add render timeouts.
- Add export timeouts.
- Avoid unbounded chart rendering.
- Add rate limits for hosted mode.

Generated UI safety:

- Do not execute AI-generated UI code in the MVP.
- If generated UI is added later, run it only in a sandboxed runtime.
- Restrict imports.
- Block arbitrary network access by default.
- Reject dynamic code loading patterns such as `eval`.
- Limit bundle size and output size.
- Keep generated UI separate from fixed templates.

Data policy:

- Do not store sensitive data by default in public or hosted mode.
- Document what is stored in `input.json` and `meta.json`.
- Add deletion support before broad public use.

## Public Distribution Checklist

Before public release:

- Add clear tool descriptions.
- Add auth for remote MCP.
- Add user or tenant isolation.
- Add audit logging for tool calls.
- Add abuse controls and quotas.
- Review MCP Apps UI resource permissions and CSP.
- Review generated UI sandbox policy if Dynamic Workers are introduced.
