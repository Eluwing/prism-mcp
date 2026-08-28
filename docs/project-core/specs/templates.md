# Template Specs

## Goal

Define the initial graphic templates and their expected data shapes.

Each template should have:

- id
- title
- description
- schema
- sample data
- good use cases
- bad use cases
- supported outputs

## MVP Validation Limits

These limits are initial guardrails for layout stability, MCP Apps iframe readability, and payload safety.

They should be adjusted after implementation and visual testing.

Global validation rules:

- All string fields are trimmed before validation.
- Trimmed strings must contain at least 1 character.
- Unknown fields are rejected.
- `null` is rejected; optional fields should be omitted instead.
- Label values within the same chart/category collection must be unique.
- Input order is preserved for trend, category, KPI, chart, and recommendation arrays.
- Chart, category, and trend numeric values must be finite numbers.
- `NaN` and `Infinity` are rejected.
- Negative chart, category, and trend values are allowed in v1.

Display rules:

- If `displayValue` is provided, use it for display.
- If `displayValue` is omitted, format `value` with `unit` when available.
- Calculation and scaling always use numeric `value`, never `displayValue`.

| Template | Field | Limit |
| --- | --- | --- |
| `bar_chart_race` | `summary` | max 280 characters |
| `bar_chart_race` | `durationSeconds` | optional integer, 5 to 600 seconds |
| `bar_chart_race` | `frames` | 1 to 240 items |
| `kpi_card` | `title` | max 60 characters |
| `kpi_card` | `subtitle` | max 100 characters |
| `kpi_card` | `value` string | max 40 characters |
| `kpi_card` | `delta` | decimal ratio, -1 to 1 |
| `kpi_card` | `deltaLabel` | max 40 characters |
| `kpi_card` | `trend` | 2 to 12 numbers |
| `kpi_card` | `footnote` | max 140 characters |
| `bar_chart_report` | `title` | max 80 characters |
| `bar_chart_report` | `subtitle` | max 120 characters |
| `bar_chart_report` | `unit` | max 16 characters |
| `bar_chart_report` | `summary` | max 280 characters |
| `bar_chart_report` | `categories` | 2 to 12 items |
| `bar_chart_report` | category `label` | max 40 characters |
| `bar_chart_report` | category `value` | finite number only |
| `bar_chart_report` | category `displayValue` | optional, max 40 characters |
| `bar_chart_report` | `highlightLabel` | optional, max 40 characters, must exactly match one category `label` |
| `executive_summary_dashboard` | `title` | max 80 characters |
| `executive_summary_dashboard` | `subtitle` | max 120 characters |
| `executive_summary_dashboard` | `summary` | max 360 characters |
| `executive_summary_dashboard` | `kpis` | exactly 3 items |
| `executive_summary_dashboard` | KPI `label` | max 32 characters |
| `executive_summary_dashboard` | KPI `value` string | max 40 characters |
| `executive_summary_dashboard` | KPI `delta` | decimal ratio, -1 to 1 |
| `executive_summary_dashboard` | KPI `deltaLabel` | max 40 characters |
| `executive_summary_dashboard` | chart `title` | max 80 characters |
| `executive_summary_dashboard` | chart `data` | 3 to 12 points |
| `executive_summary_dashboard` | chart point `label` | max 32 characters |
| `executive_summary_dashboard` | chart point `value` | finite number only |
| `executive_summary_dashboard` | chart point `displayValue` | optional, max 40 characters |
| `executive_summary_dashboard` | `recommendations` | 1 to 3 items |
| `executive_summary_dashboard` | recommendation text | max 180 characters |

## `kpi_card`

Purpose:

Display one primary metric with optional trend context.

String limits:

- `title`: max 60 characters
- `subtitle`: max 100 characters
- `value`: max 40 characters when provided as a string
- `deltaLabel`: max 40 characters
- `footnote`: max 140 characters

Array limits:

- `trend`: 2 to 12 numbers

Numeric semantics:

- `trend[]`: finite numbers only
- `delta`: decimal ratio from -1 to 1
- `delta` examples: `0.18` means +18%, `-0.04` means -4%

Required fields:

- `title`: string
- `value`: string or number

Optional fields:

- `subtitle`: string
- `delta`: decimal ratio from -1 to 1
- `deltaLabel`: string
- `trend`: array of numbers
- `footnote`: string

Sample:

```json
{
  "title": "Monthly Revenue",
  "subtitle": "June 2026",
  "value": "$123,000",
  "delta": 0.18,
  "deltaLabel": "vs last month",
  "trend": [92, 98, 104, 110, 123],
  "footnote": "Includes recurring revenue."
}
```

Good for:

- One key metric
- Fast executive summary
- Status highlight

Bad for:

- Large tables
- Multi-series comparisons
- Detailed reports

## `bar_chart_report`

Purpose:

Display categorical comparison with a short narrative summary.

String limits:

- `title`: max 80 characters
- `subtitle`: max 120 characters
- `unit`: max 16 characters
- `summary`: max 280 characters
- `highlightLabel`: max 40 characters
- category `label`: max 40 characters
- category `displayValue`: max 40 characters

Array limits:

- `categories`: 2 to 12 items

Numeric semantics:

- category `value`: finite number only
- category `displayValue`: optional formatted string for display, such as `"$82,000"` or `"18%"`

Reference semantics:

- `highlightLabel`: optional exact reference to one category `label`
- `highlightLabel` should be rejected if it does not exactly match a value in `categories[].label`
- category `label` values must be unique within `categories`

Required fields:

- `title`: string
- `categories`: array of objects with `label` and numeric `value`

Optional fields:

- `subtitle`: string
- `unit`: string
- `summary`: string
- `highlightLabel`: string
- `categories[].displayValue`: string

Sample:

```json
{
  "title": "Revenue by Region",
  "subtitle": "Q2 2026",
  "unit": "USD",
  "summary": "North America led revenue while APAC showed the fastest growth.",
  "categories": [
    { "label": "North America", "value": 82000, "displayValue": "$82,000" },
    { "label": "Europe", "value": 61000, "displayValue": "$61,000" },
    { "label": "APAC", "value": 54000, "displayValue": "$54,000" }
  ],
  "highlightLabel": "North America"
}
```

Good for:

- Category comparison
- Rankings
- Simple business reports

Bad for:

- Dense time-series charts
- Network diagrams
- Free-form documents

## `executive_summary_dashboard`

Purpose:

Display a concise executive dashboard with exactly three KPIs, one summary, one chart, and one to three recommendations.

MVP constraint:

This template is intentionally narrow in v1. Do not treat it as a general-purpose dashboard yet.

String limits:

- `title`: max 80 characters
- `subtitle`: max 120 characters
- `summary`: max 360 characters
- KPI `label`: max 32 characters
- KPI `value`: max 40 characters when provided as a string
- KPI `deltaLabel`: max 40 characters
- chart `title`: max 80 characters
- chart point `label`: max 32 characters
- chart point `displayValue`: max 40 characters
- recommendation: max 180 characters each

Array limits:

- `kpis`: exactly 3 items
- chart `data`: 3 to 12 points
- `recommendations`: 1 to 3 items

Required fields:

- `title`: string
- `summary`: string
- `kpis`: exactly 3 KPI objects
- `chart`: one chart object
- `recommendations`: 1 to 3 strings

Optional fields:

- `subtitle`: string

KPI object fields:

- `label`: string
- `value`: string or number
- `delta`: optional decimal ratio from -1 to 1
- `deltaLabel`: optional string

Chart object fields:

- `title`: string
- `type`: `"bar"` or `"line"`
- `data`: array of chart points with `label` and numeric `value`
- `data[].displayValue`: optional formatted string for display, such as `"$123,000"` or `"18%"`

Numeric semantics:

- KPI `delta`: decimal ratio from -1 to 1
- KPI `delta` examples: `0.18` means +18%, `-0.04` means -4%
- chart point `value`: finite number only

Reference semantics:

- chart point `label` values must be unique within chart `data`

Sample:

```json
{
  "title": "Sales Executive Summary",
  "subtitle": "June 2026",
  "summary": "Revenue grew while churn remained stable.",
  "kpis": [
    { "label": "Revenue", "value": "$123,000", "delta": 0.18 },
    { "label": "Growth", "value": "18%" },
    { "label": "Churn", "value": "4%", "delta": -0.01 }
  ],
  "chart": {
    "title": "Revenue Trend",
    "type": "line",
    "data": [
      { "label": "Apr", "value": 98000, "displayValue": "$98,000" },
      { "label": "May", "value": 104000, "displayValue": "$104,000" },
      { "label": "Jun", "value": 123000, "displayValue": "$123,000" }
    ]
  },
  "recommendations": [
    "Invest in APAC campaigns.",
    "Monitor churn in enterprise accounts."
  ]
}
```

Good for:

- Executive summaries
- Three-KPI reports
- Agent-generated analysis result pages

Bad for:

- Highly detailed BI exploration
- Large raw datasets
- More than three KPIs
- Multiple charts
- Pixel-perfect print layouts

## Supported Outputs

MVP:

- `webpage`
- MCP Apps inline UI where supported

Later:

- `png`
- `pdf`
- `svg`

## Generated UI Boundary

The MVP templates are fixed templates with strict input schemas.

AI-generated UI code or user-provided template code is not accepted in the MVP.

If added later, generated UI should be a separate mode, not an extension of these fixed template schemas.

## Limit Tuning

The string limits above are MVP guardrails, not final design constants.

They should be adjusted after implementing the templates and testing them in:

- MCP Apps iframe layout
- browser preview layout
- mobile-width preview
- future PNG/PDF export layout

The array limits above are also MVP guardrails.

They should be adjusted after checking chart density, axis label readability, iframe height, and export quality.
