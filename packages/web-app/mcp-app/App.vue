<script setup lang="ts">
import { computed } from "vue";

import { normalizeBarChartRaceInput } from "../../graphic-core/src";
import BarChartRacePanel from "../features/bar-chart-race/components/bar-chart-race-panel.vue";
import { barChartRaceSampleInput } from "../features/bar-chart-race/sample";
import FocusPanelShell from "../shared/components/ui/focus-panel-shell.vue";
import { bridgeState } from "./bridge";
import DebugPanel from "./debug-panel.vue";

const sampleInput = normalizeBarChartRaceInput(barChartRaceSampleInput);
const input = computed(() =>
  bridgeState.phase === "standalone" ? sampleInput : bridgeState.input
);

/* A cancellation is a terminal state but not a failure, so it reads through the
 * notice channel and keeps the neutral callout tone. */
const stateTitle = computed(
  () => bridgeState.error?.title ?? bridgeState.notice?.title ?? "Preparing preview"
);
const stateMessage = computed(
  () =>
    bridgeState.error?.message ??
    bridgeState.notice?.message ??
    "Waiting for chart data."
);
</script>

<template>
  <BarChartRacePanel
    v-if="input"
    :key="bridgeState.renderVersion"
    :input="input"
  />

  <FocusPanelShell
    v-else
    eyebrow="Prism MCP"
    :title="stateTitle"
    :subtitle="bridgeState.error || bridgeState.notice ? undefined : 'Bar chart race'"
  >
    <div class="app-state" aria-live="polite">
      <p
        class="focus-panel-callout"
        :class="{ 'focus-panel-callout--error': bridgeState.error }"
      >
        {{ stateMessage }}
      </p>

      <p v-if="bridgeState.error" class="app-state-code">
        {{ bridgeState.error.code }}
      </p>

      <ul v-if="bridgeState.error?.issues.length" class="app-state-issues">
        <li v-for="issue in bridgeState.error.issues" :key="`${issue.path}:${issue.code}`">
          <code>{{ issue.path }}</code>
          <span>{{ issue.message }}</span>
        </li>
      </ul>
    </div>
  </FocusPanelShell>

  <DebugPanel />
</template>

<style scoped>
.app-state {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 18px var(--focus-panel-gutter) 20px;
}

.app-state-code {
  width: fit-content;
  margin: 0;
  padding: 5px 8px;
  border-radius: var(--focus-panel-badge-radius);
  color: var(--focus-panel-error);
  background: rgba(225, 29, 72, 0.14);
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 12px;
}

.app-state-issues {
  display: grid;
  gap: 8px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.app-state-issues li {
  display: grid;
  grid-template-columns: minmax(120px, 0.45fr) minmax(0, 1fr);
  gap: 12px;
  padding: 10px 12px;
  border-left: 3px solid var(--focus-panel-error);
  border-radius: var(--focus-panel-badge-radius);
  background: rgba(148, 163, 184, 0.08);
}

.app-state-issues code,
.app-state-issues span {
  overflow-wrap: anywhere;
  font-size: 12.5px;
  line-height: 1.5;
}

.app-state-issues code {
  color: var(--focus-panel-error);
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
}

.app-state-issues span {
  color: var(--focus-panel-text-secondary);
}

@media (max-width: 640px) {
  .app-state-issues li {
    grid-template-columns: minmax(0, 1fr);
    gap: 4px;
  }
}
</style>
