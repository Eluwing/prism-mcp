import { describe, expect, it } from "vitest";

import {
  DEFAULT_PLAYBACK_SPEED,
  formatPlaybackSpeed,
  PLAYBACK_SPEEDS,
  rebaseTransitionStart,
  resolveEffectivePlaybackMs
} from "./playback-speed";
import { resolvePlaybackPacing } from "../../../../graphic-core/src";

const BASE_PLAYBACK_MS = 3000;

describe("playback speed", () => {
  it("offers exactly the three specified speeds and defaults to 1", () => {
    expect(PLAYBACK_SPEEDS).toEqual([0.5, 1, 2]);
    expect(DEFAULT_PLAYBACK_SPEED).toBe(1);
  });

  it("formats with the multiplication sign, not the letter x", () => {
    expect(PLAYBACK_SPEEDS.map(formatPlaybackSpeed)).toEqual(["0.5×", "1×", "2×"]);
    expect(formatPlaybackSpeed(2)).not.toContain("x");
  });

  it("divides the base duration by the multiplier", () => {
    expect(resolveEffectivePlaybackMs(BASE_PLAYBACK_MS, 0.5)).toBe(6000);
    expect(resolveEffectivePlaybackMs(BASE_PLAYBACK_MS, 1)).toBe(3000);
    expect(resolveEffectivePlaybackMs(BASE_PLAYBACK_MS, 2)).toBe(1500);
  });

  it("leaves the base duration untouched so returning to 1 restores it", () => {
    const viaFast = resolveEffectivePlaybackMs(BASE_PLAYBACK_MS, 2);
    const backToBase = resolveEffectivePlaybackMs(BASE_PLAYBACK_MS, 1);

    expect(viaFast).toBe(1500);
    expect(backToBase).toBe(BASE_PLAYBACK_MS);
  });
});

describe("rebaseTransitionStart", () => {
  it("preserves the elapsed fraction when speeding up", () => {
    // 40% through a 3000ms interval, switching to 2x (1500ms).
    const rebased = rebaseTransitionStart({
      now: 1200,
      transitionStartMs: 0,
      previousDurationMs: 3000,
      nextDurationMs: 1500
    });

    expect((1200 - rebased) / 1500).toBeCloseTo(0.4, 10);
    // 60% of the shorter interval is left, so it finishes 900ms from now.
    expect(rebased + 1500 - 1200).toBeCloseTo(900, 10);
  });

  it("preserves the elapsed fraction when slowing down", () => {
    const rebased = rebaseTransitionStart({
      now: 1200,
      transitionStartMs: 0,
      previousDurationMs: 3000,
      nextDurationMs: 6000
    });

    expect((1200 - rebased) / 6000).toBeCloseTo(0.4, 10);
    expect(rebased + 6000 - 1200).toBeCloseTo(3600, 10);
  });

  it("never rewinds past the start or overshoots the end", () => {
    const atStart = rebaseTransitionStart({
      now: 0,
      transitionStartMs: 0,
      previousDurationMs: 3000,
      nextDurationMs: 1500
    });
    const pastEnd = rebaseTransitionStart({
      now: 9000,
      transitionStartMs: 0,
      previousDurationMs: 3000,
      nextDurationMs: 1500
    });

    expect((0 - atStart) / 1500).toBeCloseTo(0, 10);
    expect((9000 - pastEnd) / 1500).toBeCloseTo(1, 10);
  });

  it("leaves the start alone when the previous duration is not positive", () => {
    expect(
      rebaseTransitionStart({
        now: 500,
        transitionStartMs: 120,
        previousDurationMs: 0,
        nextDurationMs: 1500
      })
    ).toBe(120);
  });
});

describe("composition with the shared pacing base", () => {
  it("divides the base that graphic-core derived, not a local constant", () => {
    const { frameDurationMs } = resolvePlaybackPacing({ frameCount: 31 });

    expect(frameDurationMs).toBe(BASE_PLAYBACK_MS);
    expect(resolveEffectivePlaybackMs(frameDurationMs, 2)).toBe(1500);
    expect(resolveEffectivePlaybackMs(frameDurationMs, 0.5)).toBe(6000);
  });

  it("keeps scaling a base that the clamp already moved", () => {
    // 240 frames floor at 300ms, and the viewer multiplier applies on top of that.
    const { frameDurationMs } = resolvePlaybackPacing({ frameCount: 240, durationSeconds: 5 });

    expect(frameDurationMs).toBe(300);
    expect(resolveEffectivePlaybackMs(frameDurationMs, 2)).toBe(150);
  });
});
