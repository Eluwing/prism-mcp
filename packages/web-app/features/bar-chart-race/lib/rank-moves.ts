import type { BarChartRaceFrame } from "../../../../graphic-core/src";

export type RankMoveDirection = "up" | "hold" | "down" | "entered";

export type RankMove = {
  label: string;
  /** `null` when the item was outside the previous frame's top N. */
  previousRank: number | null;
  currentRank: number;
  direction: RankMoveDirection;
};

/**
 * The rank sidebar shares its column height with the bar area, so it lists the
 * leading moves rather than every ranked item.
 */
export const RANK_MOVE_ROW_LIMIT = 4;

export const resolveFrameRanks = (
  frame: BarChartRaceFrame,
  topN: number
): Map<string, number> => {
  const ranked = [...frame.items].sort((a, b) => b.value - a.value).slice(0, topN);

  return new Map(ranked.map((item, index) => [item.label, index + 1]));
};

const resolveDirection = (
  previousRank: number | null,
  currentRank: number
): RankMoveDirection => {
  if (previousRank === null) {
    return "entered";
  }

  if (previousRank > currentRank) {
    return "up";
  }

  return previousRank === currentRank ? "hold" : "down";
};

/**
 * Derived state: never stored. The first frame has nothing to compare against and
 * reports no moves.
 */
export const resolveRankMoves = (
  previousFrame: BarChartRaceFrame | null,
  currentFrame: BarChartRaceFrame,
  topN: number,
  rowLimit = RANK_MOVE_ROW_LIMIT
): RankMove[] => {
  if (!previousFrame) {
    return [];
  }

  const previousRanks = resolveFrameRanks(previousFrame, topN);

  return [...resolveFrameRanks(currentFrame, topN).entries()]
    .sort(([, leftRank], [, rightRank]) => leftRank - rightRank)
    .slice(0, rowLimit)
    .map(([label, currentRank]) => {
      const previousRank = previousRanks.get(label) ?? null;

      return {
        label,
        previousRank,
        currentRank,
        direction: resolveDirection(previousRank, currentRank)
      };
    });
};
