<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";

import BarChartRaceRenderer from "./bar-chart-race-renderer.vue";
import { formatFrameStamp } from "../lib/format-frame-stamp";
import {
  DEFAULT_PLAYBACK_SPEED,
  formatPlaybackSpeed,
  PLAYBACK_SPEEDS
} from "../lib/playback-speed";
import { resolveRankMoves } from "../lib/rank-moves";
import { resolveBarChartRaceFrame } from "../lib/to-echarts-option";
import FocusPanelShell from "../../../shared/components/ui/focus-panel-shell.vue";
import type { PlaybackSpeed } from "../lib/playback-speed";
import type { RankMoveDirection } from "../lib/rank-moves";
import { resolvePlaybackPacing } from "../../../../graphic-core/src";
import type { BarChartRaceFrame, BarChartRaceInput } from "../../../../graphic-core/src";

const props = withDefaults(
  defineProps<{
    input: BarChartRaceInput;
    autoplay?: boolean | undefined;
  }>(),
  {
    autoplay: true
  }
);

/** Below this the rank sidebar is dropped and the header timestamp steps down. */
const COMPACT_PANEL_WIDTH_PX = 640;

const RANK_MOVE_ARROW = "→";
const UNKNOWN_RANK = "—";

const shell = ref<InstanceType<typeof FocusPanelShell> | null>(null);
const trackEl = ref<HTMLElement | null>(null);
const renderer = ref<InstanceType<typeof BarChartRaceRenderer> | null>(null);

const currentFrameIndex = ref(0);
const displayFrame = ref<BarChartRaceFrame>(resolveBarChartRaceFrame(props.input, 0));
const isPlaying = ref(props.autoplay);
const isCompact = ref(false);
/* Scrubbing suspends playback; `resumeAfterScrub` remembers whether to restart. */
const isScrubbing = ref(false);
const resumeAfterScrub = ref(false);
const speedMultiplier = ref<PlaybackSpeed>(DEFAULT_PLAYBACK_SPEED);

const frameCount = computed(() => props.input.frames.length);
const isSeekable = computed(() => frameCount.value > 1);

/* Pacing is a template display decision, so the panel derives it and the renderer
 * stays a player: `playbackMs` keeps one meaning, the base duration of a frame. */
const basePlaybackMs = computed(
  () =>
    resolvePlaybackPacing({
      frameCount: frameCount.value,
      durationSeconds: props.input.durationSeconds
    }).frameDurationMs
);
const eyebrow = "Bar chart race";

const subtitle = computed(() =>
  [props.input.subtitle, props.input.unit].filter(Boolean).join(" · ")
);

const frameStamp = computed(() => formatFrameStamp(displayFrame.value.timestamp));

const progressPercent = computed(() =>
  isSeekable.value ? (currentFrameIndex.value / (frameCount.value - 1)) * 100 : 0
);

/* Derived, never stored: compare the previous source frame with what is on screen. */
const rankMoves = computed(() =>
  resolveRankMoves(
    props.input.frames[currentFrameIndex.value - 1] ?? null,
    displayFrame.value,
    props.input.topN
  )
);

/* Selecting a speed only stores it: the renderer keeps the current frame, and a
 * paused panel stays paused. */
const selectSpeed = (speed: PlaybackSpeed) => {
  speedMultiplier.value = speed;
};

const rankRowClass = (direction: RankMoveDirection): string =>
  `bar-chart-race-rank-row--${direction}`;

const handleFrameChange = (frame: BarChartRaceFrame, frameIndex: number) => {
  displayFrame.value = frame;
  currentFrameIndex.value = frameIndex;
};

const handlePlaybackChange = (playing: boolean) => {
  isPlaying.value = playing;
};

const seekToFrame = (frameIndex: number) => {
  const boundedIndex = Math.min(Math.max(frameIndex, 0), frameCount.value - 1);

  renderer.value?.setCurrentFrame(boundedIndex, 0);
};

const seekToClientX = (clientX: number) => {
  const track = trackEl.value;

  if (!track || !isSeekable.value) {
    return;
  }

  const bounds = track.getBoundingClientRect();
  const ratio = Math.min(Math.max((clientX - bounds.left) / bounds.width, 0), 1);

  seekToFrame(Math.round(ratio * (frameCount.value - 1)));
};

/* Pointer capture keeps drag events flowing once the cursor leaves the track. It
 * is an enhancement, not a requirement, so a failure must never break the panel. */
const capturePointer = (pointerId: number) => {
  try {
    trackEl.value?.setPointerCapture(pointerId);
  } catch {
    // No active pointer to capture: scrubbing still works over the track itself.
  }
};

const releasePointer = (pointerId: number) => {
  try {
    if (trackEl.value?.hasPointerCapture(pointerId)) {
      trackEl.value.releasePointerCapture(pointerId);
    }
  } catch {
    // Already released.
  }
};

const handleTrackPointerDown = (event: PointerEvent) => {
  if (!isSeekable.value) {
    return;
  }

  resumeAfterScrub.value = isPlaying.value;
  isScrubbing.value = true;
  renderer.value?.pause();
  capturePointer(event.pointerId);
  seekToClientX(event.clientX);
};

const handleTrackPointerMove = (event: PointerEvent) => {
  if (isScrubbing.value) {
    seekToClientX(event.clientX);
  }
};

const endScrub = (event: PointerEvent) => {
  if (!isScrubbing.value) {
    return;
  }

  isScrubbing.value = false;
  releasePointer(event.pointerId);

  if (resumeAfterScrub.value) {
    renderer.value?.play();
  }

  resumeAfterScrub.value = false;
};

const handleTrackKeydown = (event: KeyboardEvent) => {
  if (!isSeekable.value) {
    return;
  }

  const lastFrameIndex = frameCount.value - 1;
  const targetIndex = {
    ArrowLeft: currentFrameIndex.value - 1,
    ArrowRight: currentFrameIndex.value + 1,
    Home: 0,
    End: lastFrameIndex
  }[event.key];

  if (targetIndex === undefined) {
    return;
  }

  event.preventDefault();
  renderer.value?.pause();
  seekToFrame(targetIndex);
};

let resizeObserver: ResizeObserver | null = null;

onMounted(() => {
  resizeObserver = new ResizeObserver(([entry]) => {
    if (entry) {
      isCompact.value = entry.contentRect.width < COMPACT_PANEL_WIDTH_PX;
    }
  });

  const shellEl = shell.value?.$el as HTMLElement | undefined;

  if (shellEl) {
    resizeObserver.observe(shellEl);
  }
});

onBeforeUnmount(() => {
  resizeObserver?.disconnect();
  resizeObserver = null;
});

watch(
  () => props.input,
  (input) => {
    currentFrameIndex.value = 0;
    displayFrame.value = resolveBarChartRaceFrame(input, 0);
  }
);
</script>

<template>
  <FocusPanelShell
    ref="shell"
    class="bar-chart-race-panel"
    :class="{ 'bar-chart-race-panel--compact': isCompact }"
    :eyebrow="eyebrow"
    :title="input.title"
    :subtitle="subtitle || undefined"
  >
    <template #aside>
      <p class="focus-panel-section-label">{{ input.timeAxis }}</p>
      <p class="bar-chart-race-stamp focus-panel-numeral">{{ frameStamp }}</p>
    </template>

    <div class="bar-chart-race-body">
      <div class="bar-chart-race-bars">
        <BarChartRaceRenderer
          ref="renderer"
          :input="input"
          :autoplay="autoplay"
          :playback-ms="basePlaybackMs"
          :speed-multiplier="speedMultiplier"
          :compact="isCompact"
          @frame-change="handleFrameChange"
          @playback-change="handlePlaybackChange"
        />
      </div>

      <aside v-if="!isCompact" class="bar-chart-race-ranks" aria-label="Rank moves">
        <p class="focus-panel-section-label">Rank moves</p>

        <div class="bar-chart-race-rank-list">
          <div
            v-for="move in rankMoves"
            :key="move.label"
            class="bar-chart-race-rank-row"
            :class="rankRowClass(move.direction)"
          >
            <span class="bar-chart-race-rank-label">{{ move.label }}</span>
            <span class="bar-chart-race-rank-move focus-panel-numeral">
              {{ move.previousRank ?? UNKNOWN_RANK }} {{ RANK_MOVE_ARROW }}
              {{ move.currentRank }}
            </span>
          </div>
        </div>

        <div class="bar-chart-race-topn">
          <p class="focus-panel-section-label">Top N</p>
          <p class="bar-chart-race-topn-value focus-panel-numeral">{{ input.topN }}</p>
        </div>
      </aside>
    </div>

    <div v-if="input.summary" class="bar-chart-race-summary">
      <p class="focus-panel-callout">{{ input.summary }}</p>
    </div>

    <template #footer>
      <div class="bar-chart-race-transport">
        <div
          ref="trackEl"
          class="bar-chart-race-track"
          role="slider"
          tabindex="0"
          :aria-label="`${input.timeAxis} position`"
          :aria-valuemin="1"
          :aria-valuemax="frameCount"
          :aria-valuenow="currentFrameIndex + 1"
          :aria-valuetext="displayFrame.timestamp"
          :aria-disabled="!isSeekable"
          @pointerdown="handleTrackPointerDown"
          @pointermove="handleTrackPointerMove"
          @pointerup="endScrub"
          @pointercancel="endScrub"
          @lostpointercapture="endScrub"
          @keydown="handleTrackKeydown"
        >
          <div class="bar-chart-race-track-fill" :style="{ width: `${progressPercent}%` }" />
          <div class="bar-chart-race-track-handle" :style="{ left: `${progressPercent}%` }" />
        </div>

        <div class="bar-chart-race-transport-row">
          <div class="bar-chart-race-transport-buttons">
            <button
              type="button"
              class="focus-panel-button"
              @click="renderer?.togglePlayback()"
            >
              {{ isPlaying ? "Pause" : "Play" }}
            </button>
            <button
              type="button"
              class="focus-panel-button focus-panel-button--secondary"
              @click="renderer?.reset()"
            >
              Reset
            </button>
          </div>

          <div class="bar-chart-race-transport-meta">
            <div class="bar-chart-race-speed">
              <p class="focus-panel-section-label focus-panel-section-label--tight">
                Speed
              </p>

              <div
                class="focus-panel-segmented"
                role="group"
                aria-label="Playback speed"
              >
                <button
                  v-for="speed in PLAYBACK_SPEEDS"
                  :key="speed"
                  type="button"
                  class="focus-panel-segment"
                  :class="{
                    'focus-panel-segment--selected': speed === speedMultiplier
                  }"
                  :aria-pressed="speed === speedMultiplier"
                  @click="selectSpeed(speed)"
                >
                  {{ formatPlaybackSpeed(speed) }}
                </button>
              </div>
            </div>

            <p class="bar-chart-race-frame-counter focus-panel-numeral">
              Frame {{ currentFrameIndex + 1 }} / {{ frameCount }}
            </p>
          </div>
        </div>
      </div>
    </template>
  </FocusPanelShell>
</template>

<style scoped>
.bar-chart-race-panel {
  --focus-panel-header-padding: 20px var(--focus-panel-gutter) 16px;
  --focus-panel-title-size: 20px;
}

.bar-chart-race-stamp {
  margin: 0;
  color: var(--focus-panel-text-primary);
  font-size: 30px;
  letter-spacing: -1px;
  line-height: 1.1;
  white-space: nowrap;
}

.bar-chart-race-panel--compact .bar-chart-race-stamp {
  font-size: 22px;
}

.bar-chart-race-body {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 160px;
}

.bar-chart-race-panel--compact .bar-chart-race-body {
  grid-template-columns: minmax(0, 1fr);
}

.bar-chart-race-bars {
  min-width: 0;
}

.bar-chart-race-ranks {
  display: flex;
  flex-direction: column;
  gap: 13px;
  padding: 18px 16px 14px;
  border-left: var(--focus-panel-divider);
}

.bar-chart-race-rank-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.bar-chart-race-rank-row {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
}

.bar-chart-race-rank-label {
  overflow: hidden;
  color: var(--focus-panel-text-secondary);
  font-size: 11.5px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.bar-chart-race-rank-move {
  flex: 0 0 auto;
  font-size: 11px;
  white-space: nowrap;
}

.bar-chart-race-rank-row--up .bar-chart-race-rank-move {
  color: var(--focus-panel-accent);
}

.bar-chart-race-rank-row--hold .bar-chart-race-rank-move {
  color: var(--focus-panel-rank-1);
}

.bar-chart-race-rank-row--down .bar-chart-race-rank-move {
  color: var(--focus-panel-negative);
}

/* Entered from outside the previous top N: nothing to compare, so stay muted. */
.bar-chart-race-rank-row--entered .bar-chart-race-rank-label,
.bar-chart-race-rank-row--entered .bar-chart-race-rank-move {
  color: var(--focus-panel-text-muted);
}

.bar-chart-race-topn {
  margin-top: auto;
  padding-top: 12px;
  border-top: var(--focus-panel-divider);
}

.bar-chart-race-topn-value {
  margin: 4px 0 0;
  color: var(--focus-panel-text-primary);
  font-size: 17px;
}

.bar-chart-race-summary {
  padding: 16px var(--focus-panel-gutter) 18px;
  border-top: var(--focus-panel-divider);
}

.bar-chart-race-transport {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 14px var(--focus-panel-gutter) 18px;
}

.bar-chart-race-track {
  position: relative;
  height: 4px;
  border-radius: 2px;
  background: var(--focus-panel-track);
  cursor: pointer;
  touch-action: none;
}

.bar-chart-race-track[aria-disabled="true"] {
  cursor: default;
}

.bar-chart-race-track:focus-visible {
  outline: 2px solid var(--focus-panel-eyebrow);
  outline-offset: 4px;
}

.bar-chart-race-track-fill {
  position: absolute;
  inset: 0 auto 0 0;
  border-radius: 2px;
  background: var(--focus-panel-accent);
}

.bar-chart-race-track-handle {
  position: absolute;
  top: -4px;
  width: 12px;
  height: 12px;
  margin-left: -6px;
  border: 2.5px solid var(--focus-panel-accent);
  border-radius: 50%;
  background: var(--focus-panel-surface);
}

.bar-chart-race-transport-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px 16px;
}

.bar-chart-race-transport-buttons {
  display: flex;
  align-items: center;
  gap: 8px;
}

.bar-chart-race-transport-meta {
  display: flex;
  align-items: center;
  gap: 14px;
}

.bar-chart-race-speed {
  display: flex;
  align-items: center;
  gap: 8px;
}

.bar-chart-race-frame-counter {
  margin: 0;
  color: var(--focus-panel-text-tertiary);
  font-size: 11px;
  letter-spacing: 1px;
  text-transform: uppercase;
  white-space: nowrap;
}
</style>
