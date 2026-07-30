<script setup lang="ts">
import type { EChartsType } from "echarts";
import { computed, markRaw, nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue";

import {
  interpolateBarChartRaceFrame,
  resolveBarChartRaceFrame,
  toBarChartRaceFrameOption
} from "../lib/to-echarts-option";
import type { BarChartRaceFrame, BarChartRaceInput } from "../../../../graphic-core/src";

const props = defineProps<{
  input: BarChartRaceInput;
}>();

const playbackMs = 3000;
const updateDurationMs = playbackMs;

const frameCount = computed(() => props.input.frames.length);
const currentFrameIndex = defineModel<number>("frameIndex", { default: 0 });
const displayFrame = ref<BarChartRaceFrame>(resolveBarChartRaceFrame(props.input, 0));
const isPlaying = ref(true);
const chartEl = ref<HTMLDivElement | null>(null);
const chart = ref<EChartsType | null>(null);
const isChartReady = ref(false);

let playbackFrame: number | null = null;
let playbackTimer: ReturnType<typeof window.setInterval> | null = null;
let transitionStartMs = 0;
let transitionFromFrame: BarChartRaceFrame | null = null;
let transitionToFrame: BarChartRaceFrame | null = null;
let isAutoAdvancing = false;
let resizeObserver: ResizeObserver | null = null;
let initFrame: number | null = null;

const currentFrame = computed(() => displayFrame.value);

const rankedItems = computed(() =>
  [...currentFrame.value.items].sort((a, b) => b.value - a.value).slice(0, props.input.topN)
);

const currentFrameMaxValue = computed(
  () => Math.max(...rankedItems.value.map((entry) => entry.value), 1)
);

const overlayItems = computed(() =>
  rankedItems.value.map((item, index) => ({
    ...item,
    formattedValue: `${Math.round(item.value).toLocaleString()} ${props.input.unit ?? ""}`.trim(),
    leftPercent: Math.min(92, Math.max(8, (item.value / currentFrameMaxValue.value) * 84)),
    topPercent: ((index + 0.5) / Math.max(props.input.topN, 1)) * 100
  }))
);

const renderChart = (frame = displayFrame.value, durationMs = updateDurationMs) => {
  if (!chart.value) {
    return;
  }

  chart.value.setOption(
    toBarChartRaceFrameOption(
      props.input,
      frame,
      durationMs
    ),
    {
      lazyUpdate: false,
      notMerge: false
    }
  );
  chart.value.resize();
  isChartReady.value = true;
};

const animateCounter = (now: number) => {
  if (!isPlaying.value || !transitionFromFrame || !transitionToFrame) {
    playbackFrame = null;
    return;
  }

  const progress = Math.min((now - transitionStartMs) / playbackMs, 1);
  const frame = interpolateBarChartRaceFrame(transitionFromFrame, transitionToFrame, progress);

  displayFrame.value = frame;

  if (progress >= 1) {
    displayFrame.value = transitionToFrame;
    transitionFromFrame = transitionToFrame;
    playbackFrame = null;
    return;
  }

  playbackFrame = window.requestAnimationFrame(animateCounter);
};

const startCounter = (fromFrame: BarChartRaceFrame, toFrame: BarChartRaceFrame) => {
  if (playbackFrame !== null) {
    window.cancelAnimationFrame(playbackFrame);
  }

  transitionFromFrame = fromFrame;
  transitionToFrame = toFrame;
  transitionStartMs = performance.now();
  playbackFrame = window.requestAnimationFrame(animateCounter);
};

const advancePlaybackFrame = () => {
  if (frameCount.value <= 1) {
    return;
  }

  const fromFrame = displayFrame.value;
  const nextFrameIndex = (currentFrameIndex.value + 1) % frameCount.value;
  const targetFrame = resolveBarChartRaceFrame(props.input, nextFrameIndex);

  isAutoAdvancing = true;
  currentFrameIndex.value = nextFrameIndex;
  isAutoAdvancing = false;
  renderChart(targetFrame, updateDurationMs);
  startCounter(fromFrame, targetFrame);
};

const startPlayback = () => {
  if (playbackTimer || frameCount.value <= 1) {
    return;
  }

  playbackTimer = window.setInterval(advancePlaybackFrame, playbackMs);
};

const stopPlayback = () => {
  if (playbackTimer) {
    window.clearInterval(playbackTimer);
    playbackTimer = null;
  }

  if (playbackFrame !== null) {
    window.cancelAnimationFrame(playbackFrame);
    playbackFrame = null;
  }

  transitionFromFrame = null;
  transitionToFrame = null;
  transitionStartMs = 0;
};

const togglePlayback = () => {
  isPlaying.value = !isPlaying.value;
};

const resetPreview = () => {
  stopPlayback();
  currentFrameIndex.value = 0;
  if (isPlaying.value) {
    startPlayback();
  }
};

const stepPreview = () => {
  stopPlayback();
  currentFrameIndex.value = (currentFrameIndex.value + 1) % frameCount.value;
  if (isPlaying.value) {
    startPlayback();
  }
};

const tryInitChart = async () => {
  if (!chartEl.value || chart.value) {
    return;
  }

  if (chartEl.value.clientWidth <= 0 || chartEl.value.clientHeight <= 0) {
    return;
  }

  const echarts = await import("echarts");
  chart.value = markRaw(echarts.init(chartEl.value, undefined, { renderer: "canvas" }));
  renderChart();
};

onMounted(async () => {
  await nextTick();

  resizeObserver = new ResizeObserver(() => {
    void tryInitChart();
    chart.value?.resize();
  });

  if (chartEl.value) {
    resizeObserver.observe(chartEl.value);
  }

  const waitForSize = () => {
    void tryInitChart();

    if (!chart.value) {
      initFrame = window.requestAnimationFrame(waitForSize);
    }
  };

  initFrame = window.requestAnimationFrame(waitForSize);
  startPlayback();
});

watch(
  () => currentFrameIndex.value,
  () => {
    if (isAutoAdvancing) {
      return;
    }

    const frame = resolveBarChartRaceFrame(props.input, currentFrameIndex.value);

    displayFrame.value = frame;
    transitionFromFrame = frame;
    transitionToFrame = frame;
    transitionStartMs = 0;
    renderChart(frame, 0);
  }
);

watch(
  frameCount,
  (count) => {
    if (currentFrameIndex.value >= count) {
      currentFrameIndex.value = Math.max(count - 1, 0);
    }
  }
);

watch(
  isPlaying,
  (playing) => {
    if (playing) {
      startPlayback();
    } else {
      stopPlayback();
    }
  }
);

onBeforeUnmount(() => {
  stopPlayback();

  if (initFrame !== null) {
    window.cancelAnimationFrame(initFrame);
    initFrame = null;
  }

  resizeObserver?.disconnect();
  resizeObserver = null;
  chart.value?.dispose();
  chart.value = null;
});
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
        <p>{{ currentFrameIndex + 1 }} / {{ frameCount }}</p>
      </div>
    </header>

    <section class="grid gap-4 md:grid-cols-[1fr_auto] md:items-center">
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
        <button
          type="button"
          class="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm font-medium text-white transition hover:bg-white/10"
          @click="stepPreview"
        >
          Next frame
        </button>
      </div>

      <label class="flex min-w-[280px] items-center gap-3 text-sm text-slate-300">
        <span class="shrink-0">Frame</span>
        <input
          v-model.number="currentFrameIndex"
          type="range"
          min="0"
          :max="frameCount - 1"
          class="h-2 w-full cursor-pointer appearance-none rounded-full bg-white/10 accent-cyan-300"
        />
      </label>
    </section>

    <section class="grid flex-1 gap-6 xl:grid-cols-[minmax(0,1fr)_280px]">
      <div class="rounded-3xl border border-white/10 bg-white/5 p-4 shadow-2xl shadow-slate-950/30">
        <ClientOnly>
          <div class="relative w-full overflow-hidden" style="height: 544px; min-height: 544px;">
            <div ref="chartEl" class="h-full w-full" style="height: 544px; min-height: 544px;" />
            <div
              class="pointer-events-none absolute bottom-[18px] left-[72px] right-[112px] top-[18px] z-20"
              aria-hidden="true"
            >
              <span
                v-for="item in overlayItems"
                :key="item.label"
                class="absolute whitespace-nowrap text-sm font-bold text-white drop-shadow-[0_1px_2px_rgba(2,6,23,0.85)] transition-[top,left] duration-300"
                :style="{
                  top: `${item.topPercent}%`,
                  left: `${item.leftPercent}%`,
                  transform: 'translate(8px, -50%)'
                }"
              >
                {{ item.formattedValue }}
              </span>
            </div>
            <div
              v-if="!isChartReady"
              class="absolute inset-0 grid place-items-center text-sm text-slate-400"
            >
              Loading chart
            </div>
          </div>
        </ClientOnly>
      </div>

      <aside class="rounded-3xl border border-white/10 bg-slate-900/70 p-4">
        <div class="space-y-4">
          <div>
            <p class="text-xs uppercase text-slate-400">Current frame</p>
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
