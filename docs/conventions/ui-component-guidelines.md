# UI Component Guidelines

This document defines the general UI component style for Prism MCP.

It applies to Nuxt/Vue feature components, shared UI wrappers, reusable template controls, and MCP Apps iframe surfaces.

## Default Rule

- Prefer props first.
- Use local constants only for repeated or meaningful values.
- Keep component responsibilities small and explicit.

## Props First

Use props when the caller should control a visual or behavioral choice.

Good examples:

- `active`
- `ariaLabel`
- `variant`
- `density`
- `tone`
- `class`
- `onClick`

Prefer props when:

- the same component is used in more than one place
- the caller should own the size or placement policy
- the value is part of the component contract

## Use Constants Sparingly

Use local constants only when they help readability.

Good reasons to extract a constant:

- a class string is repeated more than once
- a value has clear semantic meaning
- a value would otherwise make the template noisy

Avoid extracting a constant when:

- the value is used only once
- the inline version is shorter and easier to scan
- the constant name adds more noise than clarity

## Component Ownership

- The parent decides placement and grouping.
- The child decides its own size and density.
- Shared wrappers should not swallow control-specific styling policy.
- If a component needs special sizing, make that decision in the component that owns the UI.

## Template And Preview Surfaces

For template UI, preview pages, and render shells:

- keep the outer shell structural
- keep template-specific display decisions inside the template component
- use section wrappers only for grouping and separators
- avoid pushing all sizing rules into the page component

## Prefer Small Contracts

- Keep props typed and narrow.
- Pass only the styling knobs that are actually needed.
- Avoid generic style dumping grounds.
- Prefer meaningful names over catch-all utility props.

## Avoid

- Mixing unrelated control policies in one parent component.
- Overusing constants for values that are clearer inline.
- Making shared wrappers responsible for every size decision.
- Creating global UI folders for domain-specific components.

## Examples

Good component shape:

```vue
<KpiCardTemplate
  :data="data"
  theme="default"
/>

<RenderHeader
  :title="title"
  :status="status"
/>

<TemplatePreviewShell>
  <BarChartReport :data="data" />
</TemplatePreviewShell>
```

## Practical Rule

If a style choice is local to one component, keep it there.
If a style choice is part of a reusable contract, expose it through props.
If a value is repeated or meaningful, a small constant is fine.

