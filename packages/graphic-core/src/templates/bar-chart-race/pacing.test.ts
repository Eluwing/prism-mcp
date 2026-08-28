import { describe, expect, it } from "vitest";

import {
  MAX_FRAME_DURATION_MS,
  MIN_FRAME_DURATION_MS,
  resolvePlaybackPacing,
  TARGET_PLAYTHROUGH_MS
} from "./pacing";

const pace = (frameCount: number, durationSeconds?: number) =>
  resolvePlaybackPacing({ frameCount, durationSeconds });

describe("resolvePlaybackPacing", () => {
  it("reproduces the original tempo at the sample's frame count", () => {
    // 31 frames is 30 transitions, so the derived duration must land on the old constant.
    expect(pace(31).frameDurationMs).toBe(3000);
    expect(pace(31).playthroughMs).toBe(TARGET_PLAYTHROUGH_MS);
  });

  it("holds the playthrough steady as the frame count grows", () => {
    for (const frameCount of [16, 31, 61, 121, 240]) {
      expect(pace(frameCount).playthroughMs).toBe(TARGET_PLAYTHROUGH_MS);
    }
  });

  it("never drops below the reorder floor anywhere in the schema range", () => {
    for (const frameCount of [2, 31, 120, 240]) {
      expect(pace(frameCount).frameDurationMs).toBeGreaterThanOrEqual(MIN_FRAME_DURATION_MS);
    }
  });

  it("shortens a sparse race instead of letting one transition crawl", () => {
    expect(pace(2).frameDurationMs).toBe(MAX_FRAME_DURATION_MS);
    expect(pace(2).playthroughMs).toBe(6000);
    expect(pace(10).playthroughMs).toBe(54_000);
  });

  it("reports a single frame as having nothing to play", () => {
    const pacing = pace(1);

    expect(pacing.playthroughMs).toBe(0);
    expect(Number.isFinite(pacing.frameDurationMs)).toBe(true);
  });

  it("honours a requested duration the frame count can support", () => {
    const pacing = pace(31, 30);

    expect(pacing.frameDurationMs).toBe(1000);
    expect(pacing.playthroughMs).toBe(30_000);
    expect(pacing.requestedPlaythroughMs).toBe(30_000);
  });

  it("clamps a request that is too fast for the frame count", () => {
    // 5s over 239 transitions would be 21ms per frame, far under the floor.
    const pacing = pace(240, 5);

    expect(pacing.frameDurationMs).toBe(MIN_FRAME_DURATION_MS);
    expect(pacing.playthroughMs).toBeGreaterThan(pacing.requestedPlaythroughMs ?? 0);
  });

  it("clamps a request that is too slow for the frame count", () => {
    // 600s over one transition would be a ten minute single move.
    const pacing = pace(2, 600);

    expect(pacing.frameDurationMs).toBe(MAX_FRAME_DURATION_MS);
    expect(pacing.playthroughMs).toBeLessThan(pacing.requestedPlaythroughMs ?? 0);
  });

  it("leaves requestedPlaythroughMs null when the caller says nothing", () => {
    expect(pace(31).requestedPlaythroughMs).toBeNull();
  });
});
