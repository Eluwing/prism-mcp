/**
 * Viewer-facing playback speed. A divisor on the base frame duration, never a second
 * timer: the base stays untouched so returning to `1` restores the original pacing.
 *
 * The base itself comes from `resolvePlaybackPacing` in graphic-core, which both the
 * MCP server and this renderer share.
 */
export const PLAYBACK_SPEEDS = [0.5, 1, 2] as const;

export type PlaybackSpeed = (typeof PLAYBACK_SPEEDS)[number];

export const DEFAULT_PLAYBACK_SPEED: PlaybackSpeed = 1;

/** Uses the multiplication sign (U+00D7), not the letter x. */
export const formatPlaybackSpeed = (speed: PlaybackSpeed): string => `${speed}×`;

export const resolveEffectivePlaybackMs = (
  basePlaybackMs: number,
  speed: PlaybackSpeed
): number => basePlaybackMs / speed;

/**
 * Keeps the current position across a speed change: the elapsed fraction of the
 * running interpolation is preserved and only the remaining time is rescaled.
 *
 * Returns the transition start timestamp to use with the new duration.
 */
export const rebaseTransitionStart = (options: {
  now: number;
  transitionStartMs: number;
  previousDurationMs: number;
  nextDurationMs: number;
}): number => {
  const { now, transitionStartMs, previousDurationMs, nextDurationMs } = options;

  if (previousDurationMs <= 0) {
    return transitionStartMs;
  }

  const progress = Math.min(Math.max((now - transitionStartMs) / previousDurationMs, 0), 1);

  return now - progress * nextDurationMs;
};
