<script setup lang="ts">
import type { EChartsType } from "echarts";
import { computed, markRaw, nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue";

import {
  interpolateBarChartRaceFrame,
  resolveBarAreaHeight,
  resolveBarChartRaceFrame,
  resolveBarRowCount,
  toBarChartRaceFrameOption
} from "../lib/to-echarts-option";
import {
  DEFAULT_PLAYBACK_SPEED,
  rebaseTransitionStart,
  resolveEffectivePlaybackMs
} from "../lib/playback-speed";
import { resolveFocusPanelPalette } from "../../../shared/lib/focus-panel-palette";
import type { PlaybackSpeed } from "../lib/playback-speed";
import type { FocusPanelPalette } from "../../../shared/lib/focus-panel-palette";
import type { BarChartRaceFrame, BarChartRaceInput } from "../../../../graphic-core/src";

const props = withDefaults(
  defineProps<{
    input: BarChartRaceInput;
    autoplay?: boolean | undefined;
    /** Base frame duration. Speed divides this; it is never overwritten. */
    playbackMs?: number | undefined;
    speedMultiplier?: PlaybackSpeed | undefined;
    /** Narrow layout: shrinks the label column to keep the bars readable. */
    compact?: boolean | undefined;
  }>(),
  {
    autoplay: true,
    playbackMs: 3000,
    speedMultiplier: DEFAULT_PLAYBACK_SPEED,
    compact: false
  }
);

const emit = defineEmits<{
  frameChange: [frame: BarChartRaceFrame, frameIndex: number];
  playbackChange: [isPlaying: boolean];
  ready: [];
}>();

/* Fixed regardless of playback speed: a faster race must not raise the redraw rate. */
const chartUpdateIntervalMs = 1000 / 30;
const chartUpdateDurationMs = 100;

const frameCount = computed(() => props.input.frames.length);
const effectivePlaybackMs = computed(() =>
  resolveEffectivePlaybackMs(props.playbackMs, props.speedMultiplier)
);
const currentFrameIndex = ref(0);
const displayFrame = ref<BarChartRaceFrame>(resolveBarChartRaceFrame(props.input, 0));
const isPlaying = ref(props.autoplay);
const chartEl = ref<HTMLDivElement | null>(null);
const chart = ref<EChartsType | null>(null);
const isChartReady = ref(false);

/* The palette is read from the stylesheet on first paint, so resolve it lazily
 * rather than at module scope. */
let palette: FocusPanelPalette | null = null;
const resolvePalette = (): FocusPanelPalette => (palette ??= resolveFocusPanelPalette());

/* The bar area is sized by its row count so the panel keeps the design grid
 * instead of stretching bars to fill a fixed box. */
const barAreaHeight = computed(() => resolveBarAreaHeight(resolveBarRowCount(props.input)));

let playbackFrame: number | null = null;
let transitionStartMs = 0;
let transitionFromFrame: BarChartRaceFrame | null = null;
let transitionToFrame: BarChartRaceFrame | null = null;
let transitionToFrameIndex: number | null = null;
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

  chart.value.setOption(
    toBarChartRaceFrameOption(props.input, frame, {
      palette: resolvePalette(),
      updateDurationMs: durationMs,
      isCompact: props.compact
    }),
    {
      lazyUpdate: false,
      notMerge: false
    }
  );
  isChartReady.value = true;
};

const stopPlayback = () => {
  if (playbackFrame !== null) {
    window.cancelAnimationFrame(playbackFrame);
    playbackFrame = null;
  }

  transitionFromFrame = null;
  transitionToFrame = null;
  transitionToFrameIndex = null;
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

  const progress = Math.min((now - transitionStartMs) / effectivePlaybackMs.value, 1);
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
    currentFrameIndex.value = transitionToFrameIndex ?? currentFrameIndex.value;
    notifyFrameChange();
    playbackFrame = null;

    if (currentFrameIndex.value >= frameCount.value - 1) {
      isPlaying.value = false;
      return;
    }

    startPlayback();
    return;
  }

  playbackFrame = window.requestAnimationFrame(animateTransition);
};

const startTransition = (
  fromFrame: BarChartRaceFrame,
  toFrame: BarChartRaceFrame,
  toFrameIndex: number
) => {
  if (playbackFrame !== null) {
    window.cancelAnimationFrame(playbackFrame);
  }

  transitionFromFrame = fromFrame;
  transitionToFrame = toFrame;
  transitionToFrameIndex = toFrameIndex;
  transitionStartMs = performance.now();
  lastChartUpdateMs = 0;
  playbackFrame = window.requestAnimationFrame(animateTransition);
};

const resetToStart = () => {
  setCurrentFrame(0);
};

const startPlayback = () => {
  if (playbackFrame !== null || frameCount.value <= 1) {
    return;
  }

  if (currentFrameIndex.value >= frameCount.value - 1) {
    resetToStart();
  }

  const fromFrame = displayFrame.value;
  const nextFrameIndex = currentFrameIndex.value + 1;
  const targetFrame = resolveBarChartRaceFrame(props.input, nextFrameIndex);

  startTransition(fromFrame, targetFrame, nextFrameIndex);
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

watch(
  () => props.compact,
  () => {
    renderChart();
  }
);

/**
 * A speed change keeps the current position: rebase the transition start so the
 * elapsed fraction survives and only the remaining time is rescaled. While paused
 * there is nothing in flight, so the new prop value is simply picked up on resume.
 */
watch(
  () => props.speedMultiplier,
  (nextSpeed, previousSpeed) => {
    if (playbackFrame === null || !transitionFromFrame) {
      return;
    }

    transitionStartMs = rebaseTransitionStart({
      now: performance.now(),
      transitionStartMs,
      previousDurationMs: resolveEffectivePlaybackMs(props.playbackMs, previousSpeed),
      nextDurationMs: resolveEffectivePlaybackMs(props.playbackMs, nextSpeed)
    });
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
  setCurrentFrame,
  togglePlayback
});
</script>

<template>
  <div class="bar-chart-race-renderer" :style="{ height: `${barAreaHeight}px` }">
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
  color: var(--focus-panel-text-muted);
  background: var(--focus-panel-surface);
  font-family: var(--focus-panel-font-body);
  font-size: 0.875rem;
}
</style>
