import { resolvePlaybackPacing } from "./pacing";
import type { BarChartRaceInput } from "./types";

/**
 * Human-readable summary of a render, returned alongside the machine-readable payload.
 *
 * It exists so a caller learns what actually happened without parsing anything: most
 * importantly, whether the pacing it asked for survived, and what it could change if it
 * did not. Frame count is the only lever the caller has over a clamped duration.
 */
const toSeconds = (milliseconds: number): number => Math.round(milliseconds / 1000);

export const describeBarChartRaceRender = (input: BarChartRaceInput): string => {
  const frameCount = input.frames.length;
  const { playthroughMs, requestedPlaythroughMs } = resolvePlaybackPacing({
    frameCount,
    durationSeconds: input.durationSeconds
  });

  if (frameCount < 2) {
    return `Rendered "${input.title}" as a bar chart race with a single frame, which does not animate.`;
  }

  const appliedSeconds = toSeconds(playthroughMs);
  const opening = `Rendered "${input.title}" as a bar chart race: ${frameCount} frames, paced at ${appliedSeconds}s.`;

  if (requestedPlaythroughMs === null) {
    return opening;
  }

  const requestedSeconds = toSeconds(requestedPlaythroughMs);

  if (requestedSeconds === appliedSeconds) {
    return opening;
  }

  return requestedSeconds > appliedSeconds
    ? `${opening} The requested ${requestedSeconds}s was capped because ${frameCount} frames cannot stretch beyond ${appliedSeconds}s. Send more frames for a longer race.`
    : `${opening} The requested ${requestedSeconds}s was not possible because ${frameCount} frames cannot play faster than ${appliedSeconds}s. Send fewer frames for a shorter race.`;
};
