<script setup lang="ts">
import { ref } from "vue";

import { normalizeBarChartRaceInput } from "../../graphic-core/src";
import BarChartRaceRenderer from "../features/bar-chart-race/components/bar-chart-race-renderer.vue";
import { resolveBarChartRaceFrame } from "../features/bar-chart-race/lib/to-echarts-option";
import { barChartRaceSampleInput } from "../features/bar-chart-race/sample";
import type { BarChartRaceFrame } from "../../graphic-core/src";

const input = normalizeBarChartRaceInput(barChartRaceSampleInput);
const renderer = ref<InstanceType<typeof BarChartRaceRenderer> | null>(null);
const currentFrame = ref<BarChartRaceFrame>(resolveBarChartRaceFrame(input, 0));
const isPlaying = ref(true);

const handleFrameChange = (frame: BarChartRaceFrame) => {
  currentFrame.value = frame;
};

const handlePlaybackChange = (playing: boolean) => {
  isPlaying.value = playing;
};
</script>

<template>
  <main class="app-shell">
    <header class="app-header">
      <div>
        <p class="app-kicker">Prism MCP</p>
        <h1>{{ input.title }}</h1>
        <p v-if="input.subtitle" class="app-subtitle">{{ input.subtitle }}</p>
      </div>

      <div class="app-time">
        <span>{{ input.timeAxis }}</span>
        <strong>{{ currentFrame.timestamp }}</strong>
      </div>
    </header>

    <section class="chart-surface" aria-label="Bar chart race visualization">
      <BarChartRaceRenderer
        ref="renderer"
        :input="input"
        @frame-change="handleFrameChange"
        @playback-change="handlePlaybackChange"
      />
    </section>

    <footer class="app-controls">
      <button type="button" @click="renderer?.togglePlayback()">
        {{ isPlaying ? "Pause" : "Play" }}
      </button>
      <button type="button" class="secondary" @click="renderer?.reset()">
        Reset
      </button>
    </footer>
  </main>
</template>
