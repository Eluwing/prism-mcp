# Nuxt Directory Structure

## Goal

Define the directory structure for the Prism MCP Nuxt preview app and shared package boundaries.

The web app is not a marketing site. It is a render preview and template development surface for MCP Apps-generated graphics.

## Repository Shape

```text
packages/
  graphic-core/
  mcp-server/
  web-app/
```

Responsibilities:

- `graphic-core`: template registry, Zod schemas, shared render types, themes
- `mcp-server`: MCP tools, MCP Apps resources, local render store, export orchestration
- `web-app`: Nuxt preview app, template gallery, render pages, Vue visual components

## Core Principles

### Avoid Global Role Folders

Avoid putting all app code into global folders like:

```text
components/
composables/
api/
types/
utils/
```

This is convenient early but becomes noisy as templates, render pages, previews, exports, and MCP Apps surfaces grow.

Prefer feature or domain ownership.

### Split By Product Domain First

Inside the Nuxt app, organize around product areas:

```text
app/
  components/
  composables/
  pages/

features/
  renders/
  templates/
  preview/
  exports/

shared/
  components/
  composables/
  lib/
  types/
```

Use `features/` for domain-aware code.

Use `shared/` only for code that has no template or render-store knowledge.

### Feature Internals

Feature folders can use role-based subfolders:

```text
features/templates/
  components/
  composables/
  lib/
  types/

features/renders/
  components/
  composables/
  api/
  lib/
  types/
```

Common role folders:

| Directory | Purpose |
| --- | --- |
| `components/` | Vue components owned by the feature |
| `composables/` | Vue composables owned by the feature |
| `api/` | calls to Nuxt server routes or render APIs |
| `lib/` | feature-local pure logic |
| `types/` | feature-local TypeScript types |
| `constants/` | options, limits, and labels owned by the feature |

## Suggested Nuxt App Shape

```text
packages/web-app/
  app.vue
  nuxt.config.ts
  assets/
  components/
    app/
      app-shell.vue
      app-header.vue
  composables/
  layouts/
    default.vue
  pages/
    index.vue
    templates/
      index.vue
    renders/
      [renderId].vue
  server/
    api/
      renders/
        [renderId].get.ts
      templates/
        index.get.ts
  features/
    templates/
      components/
        template-gallery.vue
        template-card.vue
      lib/
        template-display.ts
      types/
        template-view-types.ts
    renders/
      components/
        render-preview-shell.vue
        render-status-badge.vue
      composables/
        use-render-record.ts
      api/
        fetch-render-record.ts
      types/
        render-view-types.ts
    preview/
      components/
        mcp-app-preview-frame.vue
      lib/
        preview-url.ts
  shared/
    components/
      ui/
        icon-button.vue
        surface.vue
    lib/
      format-number.ts
      cn.ts
    types/
      theme-types.ts
```

This structure is a starting point, not a requirement to create every folder on day one.

Create folders when the first real file belongs there.

## Template Components

Template-specific Vue components should live near the feature that owns template rendering.

Suggested shape:

```text
features/templates/components/renderers/
  kpi-card-template.vue
  bar-chart-report-template.vue
  executive-summary-dashboard-template.vue
```

If template rendering grows beyond the Nuxt app, move shared display contracts into `graphic-core` and keep Nuxt components in `web-app`.

Do not put domain-specific template components in `shared/components`.

## Import Boundaries

Use these dependency directions:

```text
app/pages/layouts -> features, shared
features -> shared, same feature
shared -> no feature imports
```

Rules:

- Pages compose features.
- Features own domain behavior.
- Shared code must not know about render ids, template ids, MCP tools, or storage.
- If two features need the same domain logic, consider moving the contract to `graphic-core`.

## Public API Policy

Do not create barrel exports by default.

Avoid:

```text
features/templates/index.ts
shared/components/index.ts
```

Reasons:

- Barrel exports can hide circular dependencies.
- They expand public surface area too early.
- They make AI-generated imports less precise.

Allowed exception:

- A feature may expose a very small public API only when another feature genuinely needs it.

## State Ownership

Prefer local and derived state.

Suggested ownership:

```text
single component UI state      -> component local state
page-level fetch state         -> composable near the feature
render record from API         -> feature composable/api
pure formatting or transforms  -> feature lib or shared lib
template schema/data types     -> graphic-core
```

Avoid storing derived values when they can be computed from render data.

## File Naming

Use kebab-case filenames.

Examples:

```text
kpi-card-template.vue
bar-chart-report-template.vue
use-render-record.ts
fetch-render-record.ts
template-view-types.ts
render-status-badge.vue
```

Suggested suffixes:

- Vue component: `*.vue`
- composable: `use-*.ts`
- API helper: `verb-noun.ts`
- type file: `*-types.ts`
- constants: `*-constants.ts` or `*-options.ts`

## Testing Placement

Keep tests close to the scope they verify.

```text
features/templates/lib/template-display.test.ts
features/renders/api/fetch-render-record.test.ts
shared/lib/format-number.test.ts
```

For visual tests, prefer Playwright tests that exercise render pages.

## Practical Rule

If a file knows about a template id, render id, or MCP Apps preview behavior, it probably belongs in a feature.

If a file can be used in any Vue app without knowing Prism MCP concepts, it can go in `shared`.

If a file defines a schema or contract used by both MCP server and web app, it belongs in `graphic-core`.

