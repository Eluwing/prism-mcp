<script setup lang="ts">
import { computed, ref, watch } from "vue";

import { normalizeBarChartRaceInput } from "../../graphic-core/src";
import BarChartRaceRenderer from "../features/bar-chart-race/components/bar-chart-race-renderer.vue";
import { resolveBarChartRaceFrame } from "../features/bar-chart-race/lib/to-echarts-option";
import { barChartRaceSampleInput } from "../features/bar-chart-race/sample";
import type { BarChartRaceFrame } from "../../graphic-core/src";
import { bridgeState } from "./bridge";
import DebugPanel from "./debug-panel.vue";

const sampleInput = normalizeBarChartRaceInput(barChartRaceSampleInput);
const input = computed(() =>
  bridgeState.phase === "standalone" ? sampleInput : bridgeState.input
);
const renderer = ref<InstanceType<typeof BarChartRaceRenderer> | null>(null);
const currentFrame = ref<BarChartRaceFrame>(resolveBarChartRaceFrame(sampleInput, 0));
const isPlaying = ref(true);

const handleFrameChange = (frame: BarChartRaceFrame) => {
  currentFrame.value = frame;
};

const handlePlaybackChange = (playing: boolean) => {
  isPlaying.value = playing;
};

watch(input, (nextInput) => {
  if (!nextInput) {
    return;
  }

  currentFrame.value = resolveBarChartRaceFrame(nextInput, 0);
  isPlaying.value = true;
});
</script>

<template>
  <main v-if="input" class="app-shell" :class="`theme-${input.theme}`">
    <header class="app-header">
      <div>
        <p class="app-kicker">Prism MCP</p>
        <h1>{{ input.title }}</h1>
        <p v-if="input.subtitle" class="app-subtitle">{{ input.subtitle }}</p>
      </div>

      <div class="app-header-actions">
        <div class="app-time">
          <span>{{ input.timeAxis }}</span>
          <strong>{{ currentFrame.timestamp }}</strong>
        </div>

        <div class="app-controls">
          <button type="button" @click="renderer?.togglePlayback()">
            {{ isPlaying ? "Pause" : "Play" }}
          </button>
          <button type="button" class="secondary" @click="renderer?.reset()">
            Reset
          </button>
        </div>
      </div>
    </header>

    <section class="chart-surface" aria-label="Bar chart race visualization">
      <BarChartRaceRenderer
        :key="bridgeState.renderVersion"
        ref="renderer"
        :input="input"
        @frame-change="handleFrameChange"
        @playback-change="handlePlaybackChange"
      />
    </section>

  </main>

  <main v-else class="app-shell app-state" aria-live="polite">
    <p class="app-kicker">Prism MCP</p>
    <h1 v-if="bridgeState.error">{{ bridgeState.error.title }}</h1>
    <h1 v-else>Preparing preview</h1>
    <p class="app-state-message">
      {{ bridgeState.error?.message ?? "Waiting for chart data." }}
    </p>

    <div v-if="bridgeState.error" class="error-code">
      {{ bridgeState.error.code }}
    </div>

    <ul v-if="bridgeState.error?.issues.length" class="validation-errors">
      <li v-for="issue in bridgeState.error.issues" :key="`${issue.path}:${issue.code}`">
        <code>{{ issue.path }}</code>
        <span>{{ issue.message }}</span>
      </li>
    </ul>
  </main>

  <DebugPanel />
</template>
