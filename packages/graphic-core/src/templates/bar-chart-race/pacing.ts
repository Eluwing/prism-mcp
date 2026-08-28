/**
 * Playback pacing for a bar chart race.
 *
 * Frame count is the caller's decision, so frame duration cannot be a constant: with a
 * fixed 3000ms per frame a playthrough lasted anywhere from seconds to minutes purely
 * as a side effect of how much data was sent. Deriving the frame duration from a target
 * playthrough removes that coupling — the tempo follows the requested runtime instead
 * of the size of the payload.
 *
 * This lives in graphic-core because both sides need the same answer: the MCP server
 * reports the applied pacing back to the caller, and the renderer plays it.
 */

/** Target for one playthrough when the caller does not ask for a duration. */
export const TARGET_PLAYTHROUGH_MS = 90_000;

/**
 * Shortest frame duration the template stays readable at. A rank change is animated
 * over exactly this long, so below it a bar teleports to its new position instead of
 * moving there — the renderer binds its reorder animation to this same value.
 */
export const MIN_FRAME_DURATION_MS = 300;

/**
 * Longest frame duration the template stays watchable at. Without it a two-frame series
 * would become one 90 second crawl.
 */
export const MAX_FRAME_DURATION_MS = 6000;

export type PlaybackPacing = {
  /** Duration of one frame transition, before any viewer-chosen speed multiplier. */
  frameDurationMs: number;
  /** How long a playthrough actually takes. Zero when there is nothing to animate. */
  playthroughMs: number;
  /** What the caller asked for, or `null` when they left the tempo to the renderer. */
  requestedPlaythroughMs: number | null;
};

/**
 * A requested duration is a request, not a command: whether it can be honoured depends
 * on the frame count, so the frame duration is clamped. Compare `playthroughMs` with
 * `requestedPlaythroughMs` to see whether the request survived.
 */
export const resolvePlaybackPacing = (options: {
  frameCount: number;
  durationSeconds?: number | undefined;
}): PlaybackPacing => {
  const { frameCount, durationSeconds } = options;
  const requestedPlaythroughMs =
    durationSeconds === undefined ? null : durationSeconds * 1000;
  /* A playthrough runs one transition per gap between frames. A single frame has no
   * gaps and never animates, but still needs a non-zero divisor. */
  const transitions = Math.max(frameCount - 1, 0);
  const frameDurationMs = Math.min(
    Math.max(
      (requestedPlaythroughMs ?? TARGET_PLAYTHROUGH_MS) / Math.max(transitions, 1),
      MIN_FRAME_DURATION_MS
    ),
    MAX_FRAME_DURATION_MS
  );

  return {
    frameDurationMs,
    playthroughMs: frameDurationMs * transitions,
    requestedPlaythroughMs
  };
};
