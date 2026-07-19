# MCP Contract

## Intent

Define the minimum MCP-facing contract for the bar chart race demo.

This document is specific to the demo and should be read alongside the broader MCP tool and template specs.

## MVP Rule

The first version is preview-only.

Supported output in v1:

- `webpage`

Later outputs:

- `png`
- `pdf`
- `mp4`

## Tools

The demo should begin with the same core tool set already chosen for Prism MCP:

- `list_templates`
- `describe_template`
- `render_graphic`

Optional future tools:

- `get_render_status`
- `export_render`

## Template Contract

The bar chart race template should accept a normalized shape rather than raw chart configuration.

Suggested logical fields:

- `title`
- `subtitle`
- `timeAxis`
- `items`
- `frames`
- `highlightLabel`
- `theme`

The actual field names can be finalized during implementation, but the contract should stay strict and stable once chosen.

## Render Result Contract

The render result should return:

- a `renderId`
- a Claude-visible UI resource URI
- a fallback browser URL
- a title
- a status that is immediately ready for v1

The preview result should not promise export artifacts yet.

## Error Contract

Errors should be explicit and machine readable.

Recommended error buckets:

- `UNKNOWN_TEMPLATE`
- `VALIDATION_ERROR`
- `UNSUPPORTED_OUTPUT`
- `UNSUPPORTED_THEME`
- `RENDER_STORE_ERROR`
- `INTERNAL_ERROR`

Validation errors should identify the template and the failing field path.

## Compatibility Notes

The demo should stay compatible with future export work by keeping the render record, template schema, and preview page as the shared source of truth.

That way, PNG/PDF/MP4 can be added as separate delivery paths without changing the basic MCP contract.

