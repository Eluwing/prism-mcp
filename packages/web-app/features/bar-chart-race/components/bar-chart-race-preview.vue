<script setup lang="ts">
import BarChartRacePanel from "./bar-chart-race-panel.vue";
import type { BarChartRaceInput } from "../../../../graphic-core/src";

/**
 * Browser fallback for a bar chart race render. It renders the same Focus Panel
 * the MCP Apps iframe does so the two surfaces cannot drift apart; the page frame
 * around it is the only difference.
 */
defineProps<{
  input: BarChartRaceInput;
}>();
</script>

<template>
  <section class="mx-auto flex w-full max-w-3xl flex-col gap-4 px-6 py-8">
    <p class="focus-panel-section-label">Browser fallback</p>

    <ClientOnly>
      <BarChartRacePanel :input="input" />
    </ClientOnly>
  </section>
</template>
