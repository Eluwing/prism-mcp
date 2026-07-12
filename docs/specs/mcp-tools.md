# MCP Tool Specs

## Goal

Define the initial MCP tools exposed by Prism MCP.

## Tools

Initial tools:

- `list_templates`
- `describe_template`
- `render_graphic`

Future tools:

- `get_render_status`
- `export_render`
- `validate_data`
- `list_renders`
- `delete_render`
- `update_render`

Future modes:

- `generated_ui`: AI-generated Vue/SFC code, generated UI code, or user-provided template code rendered in a sandboxed runtime such as Cloudflare Dynamic Workers

`generated_ui` is not part of v1.

## `list_templates`

Purpose:

Return templates available to the agent.

Input:

```json
{}
```

Output:

```json
{
  "templates": [
    {
      "id": "kpi_card",
      "title": "KPI Card",
      "description": "Display one primary metric with optional trend context.",
      "supportedOutputs": ["webpage"]
    }
  ]
}
```

## `describe_template`

Purpose:

Return schema and usage guidance for one template.

Input:

```json
{
  "template": "kpi_card"
}
```

Output:

```json
{
  "id": "kpi_card",
  "title": "KPI Card",
  "description": "Display one primary metric with optional trend context.",
  "requiredFields": ["title", "value"],
  "optionalFields": ["subtitle", "delta", "trend", "footnote"],
  "goodFor": ["single KPI", "quick metric summary"],
  "badFor": ["multi-series analysis", "large tables"],
  "sampleData": {}
}
```

## `render_graphic`

Purpose:

Validate data, create a render record, and return an MCP Apps UI resource plus fallback URL.

MVP behavior:

- Synchronous execution only
- Returns `ready` immediately after validation and storage
- `output` accepts only `"webpage"` in v1
- `theme` accepts `"default"` or `"dark"`
- PNG/PDF/SVG export is not implemented in v1
- Status polling is not required in v1
- AI-generated UI code is not accepted in v1

Input:

```json
{
  "template": "kpi_card",
  "data": {},
  "output": "webpage",
  "theme": "default"
}
```

Defaults:

- `output` defaults to `"webpage"` when omitted.
- `theme` defaults to `"default"` when omitted.

Output:

```json
{
  "type": "graphic_render",
  "status": "ready",
  "renderId": "rnd_abc123",
  "template": "kpi_card",
  "output": "webpage",
  "theme": "default",
  "uiResourceUri": "ui://render/rnd_abc123",
  "fallbackUrl": "http://localhost:3000/renders/rnd_abc123",
  "title": "KPI Card"
}
```

The MCP tool result should include:

- human-readable text in `content`
- machine-readable JSON in `structuredContent`
- MCP Apps UI metadata where supported

MCP result wrapping:

- Every tool result should include human-readable `content`.
- Successful render results should include `structuredContent`.
- `structuredContent` for successful render calls must follow `GraphicRenderResult`.
- Errors should use `isError: true`.
- Error `structuredContent` should follow `GraphicToolError`.

Supported input values in v1:

```json
{
  "output": ["webpage"],
  "theme": ["default", "dark"]
}
```

Unsupported in v1:

- generated UI code
- user-provided templates
- Dynamic Workers rendering

## Error Shape

Tool execution errors should return `isError: true` with a concise human-readable message in `content`.

Validation errors should name the template and invalid fields.

Error details should use path/message pairs.

Example:

```json
{
  "isError": true,
  "content": [
    {
      "type": "text",
      "text": "Invalid data for kpi_card: title is required."
    }
  ],
  "structuredContent": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid data for kpi_card.",
    "details": [
      {
        "path": "data.title",
        "message": "Required"
      }
    ]
  }
}
```

## Shared Result Types

```ts
type GraphicRenderResult = {
  type: "graphic_render";
  status: "ready";
  renderId: string;
  template: string;
  output: "webpage";
  theme: "default" | "dark";
  title: string;
  uiResourceUri: string;
  fallbackUrl: string;
};

type GraphicToolError = {
  code:
    | "UNKNOWN_TEMPLATE"
    | "VALIDATION_ERROR"
    | "UNSUPPORTED_OUTPUT"
    | "UNSUPPORTED_THEME"
    | "RENDER_STORE_ERROR"
    | "INTERNAL_ERROR";
  message: string;
  details?: Array<{
    path: string;
    message: string;
  }>;
};
```

## Error Codes

`UNKNOWN_TEMPLATE`:

The requested template id does not exist in the template registry.

`VALIDATION_ERROR`:

The tool input or template data failed schema validation.

`UNSUPPORTED_OUTPUT`:

The requested output is not supported in v1. Only `webpage` is supported.

`UNSUPPORTED_THEME`:

The requested theme is not supported in v1. Only `default` and `dark` are supported.

`RENDER_STORE_ERROR`:

The local render record could not be written or read.

`INTERNAL_ERROR`:

An unexpected error occurred.
