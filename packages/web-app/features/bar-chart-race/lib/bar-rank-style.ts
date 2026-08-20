import type { FocusPanelPalette } from "../../../shared/lib/focus-panel-palette";

/**
 * Focus Panel colors a bar row on two axes: rank drives a brightness ladder,
 * and `highlightLabel` overrides that ladder with the single brand cyan slot.
 */
export type BarRankStyle = {
  bar: string;
  label: string;
  value: string;
};

/** From rank 3 down, labels and values drop to the muted pair. */
const MUTED_RANK = 3;

export const resolveBarRankStyle = (
  palette: FocusPanelPalette,
  rank: number,
  isHighlighted: boolean
): BarRankStyle => {
  if (isHighlighted) {
    return {
      bar: palette.accent,
      label: palette.textPrimary,
      value: palette.eyebrow
    };
  }

  const ladder = palette.rankLadder;
  const ladderIndex = Math.min(Math.max(rank, 1), ladder.length) - 1;
  const isMuted = rank >= MUTED_RANK;

  return {
    bar: ladder[ladderIndex] ?? ladder[ladder.length - 1] ?? palette.accent,
    label: isMuted ? palette.textMuted : palette.textSecondary,
    value: isMuted ? palette.textValueMuted : palette.textPrimary
  };
};
