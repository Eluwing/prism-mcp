<script setup lang="ts">
import { computed, ref, watch } from "vue";

import BarChartRaceRenderer from "./bar-chart-race-renderer.vue";
import { resolveBarChartRaceFrame } from "../lib/to-echarts-option";
import type { BarChartRaceFrame, BarChartRaceInput } from "../../../../graphic-core/src";

const props = defineProps<{
  input: BarChartRaceInput;
}>();

const renderer = ref<InstanceType<typeof BarChartRaceRenderer> | null>(null);
const currentFrame = ref<BarChartRaceFrame>(resolveBarChartRaceFrame(props.input, 0));
const isPlaying = ref(true);

const rankedItems = computed(() =>
  [...currentFrame.value.items].sort((a, b) => b.value - a.value).slice(0, props.input.topN)
);

const currentFrameMaxValue = computed(
  () => Math.max(...rankedItems.value.map((entry) => entry.value), 1)
);

const togglePlayback = () => {
  renderer.value?.togglePlayback();
};

const resetPreview = () => {
  renderer.value?.reset();
};

const handleFrameChange = (frame: BarChartRaceFrame) => {
  currentFrame.value = frame;
};

const handlePlaybackChange = (playing: boolean) => {
  isPlaying.value = playing;
};

watch(
  () => props.input,
  (input) => {
    currentFrame.value = resolveBarChartRaceFrame(input, 0);
  }
);
</script>

<template>
  <section class="flex min-h-[calc(100vh-2rem)] flex-col gap-6 px-6 py-6">
    <header class="flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-5">
      <div class="space-y-2">
        <p class="text-xs font-semibold uppercase text-cyan-300">
          Bar Chart Race Preview
        </p>
        <div class="space-y-1">
          <h1 class="text-3xl font-semibold text-white">
            {{ input.title }}
          </h1>
          <p v-if="input.subtitle" class="max-w-3xl text-sm leading-6 text-slate-300">
            {{ input.subtitle }}
          </p>
        </div>
      </div>

      <div class="text-right text-sm text-slate-400">
        <p>{{ input.timeAxis }}: {{ currentFrame.timestamp }}</p>
      </div>
    </header>

    <section class="flex items-center">
      <div class="flex flex-wrap items-center gap-3">
        <button
          type="button"
          class="inline-flex items-center gap-2 rounded-full border border-cyan-400/30 bg-cyan-400/10 px-4 py-2 text-sm font-medium text-cyan-200 transition hover:bg-cyan-400/20"
          @click="togglePlayback"
        >
          {{ isPlaying ? "Pause" : "Play" }}
        </button>
        <button
          type="button"
          class="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm font-medium text-white transition hover:bg-white/10"
          @click="resetPreview"
        >
          Reset
        </button>
      </div>
    </section>

    <section class="grid flex-1 gap-6 xl:grid-cols-[minmax(0,1fr)_280px]">
      <div class="rounded-3xl border border-white/10 bg-white/5 p-4 shadow-2xl shadow-slate-950/30">
        <ClientOnly>
          <BarChartRaceRenderer
            ref="renderer"
            :input="input"
            @frame-change="handleFrameChange"
            @playback-change="handlePlaybackChange"
          />
        </ClientOnly>
      </div>

      <aside class="rounded-3xl border border-white/10 bg-slate-900/70 p-4">
        <div class="space-y-4">
          <div>
            <p class="text-xs uppercase text-slate-400">{{ input.timeAxis }}</p>
            <p class="mt-1 text-lg font-semibold text-white">{{ currentFrame.timestamp }}</p>
          </div>

          <div class="space-y-3">
            <div
              v-for="(item, index) in rankedItems"
              :key="item.label"
              class="flex items-center justify-between border-b border-white/5 pb-2 last:border-b-0"
            >
              <div>
                <p class="text-sm font-medium text-white">
                  {{ index + 1 }}. {{ item.label }}
                </p>
                <p class="text-xs text-slate-400">
                  {{ item.displayValue ?? item.value }} {{ input.unit ?? "" }}
                </p>
              </div>
              <div class="h-2 w-24 overflow-hidden rounded-full bg-white/10" aria-hidden="true">
                <div
                  class="h-full rounded-full bg-cyan-400"
                  :style="{
                    width: `${Math.max(8, Math.round((item.value / currentFrameMaxValue) * 100))}%`
                  }"
                />
              </div>
            </div>
          </div>
        </div>
      </aside>
    </section>
  </section>
</template>
