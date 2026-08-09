<script setup lang="ts">
import type { EChartsType } from "echarts";
import { computed, markRaw, nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue";

import {
  interpolateBarChartRaceFrame,
  resolveBarChartRaceFrame,
  toBarChartRaceFrameOption
} from "../lib/to-echarts-option";
import type { BarChartRaceFrame, BarChartRaceInput } from "../../../../graphic-core/src";

const props = withDefaults(
  defineProps<{
    input: BarChartRaceInput;
    autoplay?: boolean;
    playbackMs?: number;
  }>(),
  {
    autoplay: true,
    playbackMs: 3000
  }
);

const emit = defineEmits<{
  frameChange: [frame: BarChartRaceFrame, frameIndex: number];
  playbackChange: [isPlaying: boolean];
  ready: [];
}>();

const chartUpdateIntervalMs = 1000 / 30;
const chartUpdateDurationMs = 100;

const frameCount = computed(() => props.input.frames.length);
const currentFrameIndex = ref(0);
const displayFrame = ref<BarChartRaceFrame>(resolveBarChartRaceFrame(props.input, 0));
const isPlaying = ref(props.autoplay);
const chartEl = ref<HTMLDivElement | null>(null);
const chart = ref<EChartsType | null>(null);
const isChartReady = ref(false);

let playbackFrame: number | null = null;
let playbackTimer: number | null = null;
let transitionStartMs = 0;
let transitionFromFrame: BarChartRaceFrame | null = null;
let transitionToFrame: BarChartRaceFrame | null = null;
let lastChartUpdateMs = 0;
let resizeObserver: ResizeObserver | null = null;
let initFrame: number | null = null;
let isInitializingChart = false;

const notifyFrameChange = () => {
  emit("frameChange", displayFrame.value, currentFrameIndex.value);
};

const renderChart = (frame = displayFrame.value, durationMs = 0) => {
  if (!chart.value) {
    return;
  }

  chart.value.setOption(toBarChartRaceFrameOption(props.input, frame, durationMs), {
    lazyUpdate: false,
    notMerge: false
  });
  isChartReady.value = true;
};

const stopPlayback = () => {
  if (playbackTimer !== null) {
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
  lastChartUpdateMs = 0;
};

const setCurrentFrame = (frameIndex: number, durationMs = 0) => {
  currentFrameIndex.value = frameIndex;
  displayFrame.value = resolveBarChartRaceFrame(props.input, frameIndex);
  renderChart(displayFrame.value, durationMs);
  notifyFrameChange();
};

const animateTransition = (now: number) => {
  if (!isPlaying.value || !transitionFromFrame || !transitionToFrame) {
    playbackFrame = null;
    return;
  }

  const progress = Math.min((now - transitionStartMs) / props.playbackMs, 1);
  displayFrame.value = interpolateBarChartRaceFrame(
    transitionFromFrame,
    transitionToFrame,
    progress
  );
  notifyFrameChange();

  if (progress >= 1 || now - lastChartUpdateMs >= chartUpdateIntervalMs) {
    renderChart(displayFrame.value, chartUpdateDurationMs);
    lastChartUpdateMs = now;
  }

  if (progress >= 1) {
    displayFrame.value = transitionToFrame;
    transitionFromFrame = transitionToFrame;
    notifyFrameChange();
    playbackFrame = null;
    return;
  }

  playbackFrame = window.requestAnimationFrame(animateTransition);
};

const startTransition = (fromFrame: BarChartRaceFrame, toFrame: BarChartRaceFrame) => {
  if (playbackFrame !== null) {
    window.cancelAnimationFrame(playbackFrame);
  }

  transitionFromFrame = fromFrame;
  transitionToFrame = toFrame;
  transitionStartMs = performance.now();
  lastChartUpdateMs = 0;
  playbackFrame = window.requestAnimationFrame(animateTransition);
};

const resetToStart = () => {
  setCurrentFrame(0);
  transitionFromFrame = displayFrame.value;
  transitionToFrame = displayFrame.value;
};

const advancePlaybackFrame = () => {
  if (frameCount.value <= 1) {
    return;
  }

  if (currentFrameIndex.value >= frameCount.value - 1) {
    stopPlayback();
    isPlaying.value = false;
    resetToStart();
    return;
  }

  const fromFrame = displayFrame.value;
  const nextFrameIndex = currentFrameIndex.value + 1;
  const targetFrame = resolveBarChartRaceFrame(props.input, nextFrameIndex);

  currentFrameIndex.value = nextFrameIndex;
  startTransition(fromFrame, targetFrame);
};

const startPlayback = () => {
  if (playbackTimer !== null || frameCount.value <= 1) {
    return;
  }

  playbackTimer = window.setInterval(advancePlaybackFrame, props.playbackMs);
};

const play = () => {
  isPlaying.value = true;
};

const pause = () => {
  isPlaying.value = false;
};

const togglePlayback = () => {
  isPlaying.value = !isPlaying.value;
};

const reset = () => {
  stopPlayback();
  resetToStart();

  if (isPlaying.value) {
    startPlayback();
  }
};

const tryInitChart = async () => {
  const element = chartEl.value;

  if (
    !element ||
    chart.value ||
    isInitializingChart ||
    element.clientWidth <= 0 ||
    element.clientHeight <= 0
  ) {
    return;
  }

  isInitializingChart = true;

  try {
    const echarts = await import("echarts");

    if (!chart.value && chartEl.value === element && element.isConnected) {
      chart.value = markRaw(echarts.init(element, undefined, { renderer: "canvas" }));
      renderChart();
      emit("ready");
    }
  } finally {
    isInitializingChart = false;
  }
};

onMounted(async () => {
  await nextTick();
  notifyFrameChange();
  emit("playbackChange", isPlaying.value);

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

  if (isPlaying.value) {
    startPlayback();
  }
});

watch(
  isPlaying,
  (playing) => {
    emit("playbackChange", playing);

    if (playing) {
      startPlayback();
    } else {
      stopPlayback();
    }
  },
  { flush: "sync" }
);

watch(
  () => props.input,
  () => {
    const shouldResume = isPlaying.value;

    stopPlayback();
    resetToStart();

    if (shouldResume) {
      startPlayback();
    }
  }
);

watch(
  () => props.autoplay,
  (autoplay) => {
    isPlaying.value = autoplay;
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

defineExpose({
  pause,
  play,
  reset,
  togglePlayback
});
</script>

<template>
  <div class="bar-chart-race-renderer">
    <div ref="chartEl" class="bar-chart-race-canvas" />
    <div v-if="!isChartReady" class="bar-chart-race-loading">
      Loading chart
    </div>
  </div>
</template>

<style scoped>
.bar-chart-race-renderer {
  position: relative;
  width: 100%;
  height: var(--bar-chart-race-height, 544px);
  min-height: var(--bar-chart-race-min-height, 360px);
  overflow: hidden;
}

.bar-chart-race-canvas {
  width: 100%;
  height: 100%;
}

.bar-chart-race-loading {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  color: #94a3b8;
  font-size: 0.875rem;
}
</style>
