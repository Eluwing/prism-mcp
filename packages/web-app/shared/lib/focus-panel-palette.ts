/**
 * Reads the Focus Panel color tokens out of `focus-panel.css` so canvas
 * renderers can paint with the same values the DOM uses.
 *
 * `focus-panel.css` stays the single source of truth. The literals below are a
 * defensive mirror for the case where the stylesheet has not applied yet (SSR,
 * or a unit test with no document); keep them in sync when the CSS changes.
 */
export type FocusPanelPalette = {
  accent: string;
  eyebrow: string;
  surface: string;
  divider: string;
  textPrimary: string;
  textSecondary: string;
  textTertiary: string;
  textMuted: string;
  textValueMuted: string;
  /** Rank ladder, brightest rank first. Ranks past the end reuse the last entry. */
  rankLadder: readonly string[];
  fontDisplay: string;
  fontBody: string;
};

const FALLBACK_PALETTE: FocusPanelPalette = {
  accent: "#00a9e0",
  eyebrow: "#56c2e7",
  surface: "#0f172a",
  divider: "rgba(148, 163, 184, 0.16)",
  textPrimary: "#ffffff",
  textSecondary: "#e2e8f0",
  textTertiary: "rgba(255, 255, 255, 0.55)",
  textMuted: "#94a3b8",
  textValueMuted: "#cbd5e1",
  rankLadder: ["#7fcbea", "#56c2e7", "#2e7ca6", "#1a4e7b", "#143c55"],
  fontDisplay: 'Montserrat, ui-sans-serif, system-ui, sans-serif',
  fontBody: 'ui-sans-serif, system-ui, sans-serif'
};

const RANK_LADDER_LENGTH = FALLBACK_PALETTE.rankLadder.length;

export const resolveFocusPanelPalette = (): FocusPanelPalette => {
  if (typeof document === "undefined") {
    return FALLBACK_PALETTE;
  }

  const computedStyle = window.getComputedStyle(document.documentElement);
  const readToken = (name: string, fallback: string): string => {
    const value = computedStyle.getPropertyValue(name).trim();

    return value === "" ? fallback : value;
  };

  return {
    accent: readToken("--focus-panel-accent", FALLBACK_PALETTE.accent),
    eyebrow: readToken("--focus-panel-eyebrow", FALLBACK_PALETTE.eyebrow),
    surface: readToken("--focus-panel-surface", FALLBACK_PALETTE.surface),
    divider: readToken("--focus-panel-divider-color", FALLBACK_PALETTE.divider),
    textPrimary: readToken("--focus-panel-text-primary", FALLBACK_PALETTE.textPrimary),
    textSecondary: readToken("--focus-panel-text-secondary", FALLBACK_PALETTE.textSecondary),
    textTertiary: readToken("--focus-panel-text-tertiary", FALLBACK_PALETTE.textTertiary),
    textMuted: readToken("--focus-panel-text-muted", FALLBACK_PALETTE.textMuted),
    textValueMuted: readToken(
      "--focus-panel-text-value-muted",
      FALLBACK_PALETTE.textValueMuted
    ),
    rankLadder: Array.from({ length: RANK_LADDER_LENGTH }, (_, index) =>
      readToken(`--focus-panel-rank-${index + 1}`, FALLBACK_PALETTE.rankLadder[index] ?? "")
    ),
    fontDisplay: readToken("--focus-panel-font-display", FALLBACK_PALETTE.fontDisplay),
    fontBody: readToken("--focus-panel-font-body", FALLBACK_PALETTE.fontBody)
  };
};
