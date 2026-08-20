<script setup lang="ts">
/**
 * Focus Panel shell: the deep-lapis surface that a template renders inside.
 *
 * The shell owns the brand rail, the header frame, and the dividers between
 * regions. It stays structural on purpose — template-specific display decisions
 * belong to the template component, which can retune the header through
 * `--focus-panel-header-padding` and `--focus-panel-title-size`.
 *
 * Shared by the MCP Apps iframe and the Nuxt browser fallback so the two
 * surfaces cannot drift apart.
 */
import type { VNode } from "vue";

defineProps<{
  eyebrow: string;
  title: string;
  subtitle?: string | undefined;
}>();

defineSlots<{
  /** Header right column: timestamp, counter, or nothing. */
  aside?: () => VNode[];
  /** Main region, below the header divider. */
  default?: () => VNode[];
  /** Footer region, separated by its own divider. Transport controls live here. */
  footer?: () => VNode[];
}>();
</script>

<template>
  <div class="focus-panel">
    <div class="focus-panel-rail" aria-hidden="true" />

    <div class="focus-panel-content">
      <header class="focus-panel-header">
        <div class="focus-panel-heading">
          <p class="focus-panel-eyebrow">{{ eyebrow }}</p>
          <h1 class="focus-panel-title">{{ title }}</h1>
          <p v-if="subtitle" class="focus-panel-subtitle">{{ subtitle }}</p>
        </div>

        <div v-if="$slots.aside" class="focus-panel-header-aside">
          <slot name="aside" />
        </div>
      </header>

      <slot />

      <footer v-if="$slots.footer" class="focus-panel-footer">
        <slot name="footer" />
      </footer>
    </div>
  </div>
</template>

<style scoped>
.focus-panel {
  display: flex;
  width: 100%;
  border-radius: var(--focus-panel-radius);
  background: var(--focus-panel-surface);
  font-family: var(--focus-panel-font-body);
  overflow: hidden;
}

.focus-panel-rail {
  flex: 0 0 var(--focus-panel-rail-width);
  width: var(--focus-panel-rail-width);
  background: var(--focus-panel-rail);
}

.focus-panel-content {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  min-width: 0;
}

.focus-panel-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  padding: var(--focus-panel-header-padding);
  border-bottom: var(--focus-panel-divider);
}

.focus-panel-heading {
  display: flex;
  flex-direction: column;
  gap: 5px;
  min-width: 0;
}

.focus-panel-eyebrow {
  margin: 0;
  color: var(--focus-panel-eyebrow);
  font-family: var(--focus-panel-font-display);
  font-size: 9.5px;
  font-weight: 700;
  letter-spacing: 1.6px;
  text-transform: uppercase;
}

.focus-panel-title {
  margin: 0;
  color: var(--focus-panel-text-primary);
  font-size: var(--focus-panel-title-size, 18px);
  font-weight: 700;
  line-height: 1.35;
}

.focus-panel-subtitle {
  margin: 0;
  color: var(--focus-panel-text-tertiary);
  font-size: 12.5px;
}

.focus-panel-header-aside {
  display: flex;
  flex: 0 0 auto;
  flex-direction: column;
  align-items: flex-end;
  gap: 2px;
}

.focus-panel-footer {
  border-top: var(--focus-panel-divider);
}
</style>
