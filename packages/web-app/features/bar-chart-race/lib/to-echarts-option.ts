import type { EChartsOption } from "echarts";

import { resolveBarRankStyle } from "./bar-rank-style";
import { resolveFrameRanks } from "./rank-moves";
import { MIN_FRAME_DURATION_MS } from "../../../../graphic-core/src";
import type { FocusPanelPalette } from "../../../shared/lib/focus-panel-palette";
import type {
  BarChartRaceFrame,
  BarChartRaceFrameItem,
  BarChartRaceInput
} from "../../../../graphic-core/src";

/* Focus Panel bar geometry. These drive layout math, so they live here rather
 * than in CSS: the panel derives its chart height from the row count. */
const BAR_HEIGHT_PX = 21;
const BAR_GAP_PX = 12;
const BAR_BAND_PX = BAR_HEIGHT_PX + BAR_GAP_PX;
/* ECharts centers each bar in its band, so half a gap is already reserved above
 * the first row and below the last one. Subtract it from the design padding. */
const GRID_TOP_PX = 18 - BAR_GAP_PX / 2;
const GRID_BOTTOM_PX = 14 - BAR_GAP_PX / 2;
const BAR_AREA_INSET_PX = 18;
const LABEL_COLUMN_PX = 78;
/* Narrow panels give up label width before value legibility. */
const LABEL_COLUMN_COMPACT_PX = 64;
const LABEL_GAP_PX = 10;
const VALUE_GAP_PX = 8;
/* Value text sits outside the bar, so the longest bar must stop short of the
 * right edge by this much. Sized for Montserrat 700 12px compact numerals. */
const VALUE_GUTTER_PX = 96;
const LABEL_FONT_SIZE_PX = 12;
const VALUE_FONT_SIZE_PX = 12;

export const resolveBarChartRaceFrame = (
  input: BarChartRaceInput,
  frameIndex: number
): BarChartRaceFrame => {
  const boundedIndex = Math.min(Math.max(frameIndex, 0), input.frames.length - 1);
  const frame = input.frames[boundedIndex];

  if (!frame) {
    throw new RangeError("Bar chart race input requires at least one frame.");
  }

  return frame;
};

const resolveStableLabels = (input: BarChartRaceInput): string[] => {
  const labels = new Set<string>();

  for (const frame of input.frames) {
    for (const item of frame.items) {
      labels.add(item.label);
    }
  }

  return Array.from(labels);
};

/**
 * The most rows the chart can ever show: `topN` capped by the number of distinct
 * labels across every frame. Both the canvas height and the category axis are
 * derived from it, so a `topN` larger than the data cannot squeeze the bars.
 */
export const resolveBarRowCount = (input: BarChartRaceInput): number =>
  Math.max(Math.min(input.topN, resolveStableLabels(input).length), 1);

/** Height the chart canvas needs to place `rowCount` rows on the design grid. */
export const resolveBarAreaHeight = (rowCount: number): number =>
  BAR_BAND_PX * rowCount + GRID_TOP_PX + GRID_BOTTOM_PX;

const compactValueFormat = new Intl.NumberFormat("en-US", {
  notation: "compact",
  maximumFractionDigits: 1
});

/**
 * Display rule: prefer `displayValue`, otherwise format `value`. Interpolated
 * frames carry no `displayValue`, so the fallback uses compact notation to match
 * the shape callers normally send (`58155` -> `58.2K`).
 */
export const formatBarValue = (item: BarChartRaceFrameItem): string =>
  item.displayValue ?? compactValueFormat.format(Math.round(item.value));

export const interpolateBarChartRaceFrame = (
  fromFrame: BarChartRaceFrame,
  toFrame: BarChartRaceFrame,
  progress: number
): BarChartRaceFrame => {
  const labels = new Set<string>();

  for (const item of fromFrame.items) {
    labels.add(item.label);
  }

  for (const item of toFrame.items) {
    labels.add(item.label);
  }

  const items: BarChartRaceFrameItem[] = Array.from(labels).map((label) => {
    const fromItem = fromFrame.items.find((item) => item.label === label);
    const toItem = toFrame.items.find((item) => item.label === label);
    const fromValue = fromItem?.value ?? 0;
    const toValue = toItem?.value ?? fromValue;
    const value = Math.round(fromValue + (toValue - fromValue) * progress);

    return {
      label,
      value
    };
  });

  return {
    timestamp: progress >= 1 ? toFrame.timestamp : fromFrame.timestamp,
    items
  };
};

export type BarChartRaceOptionContext = {
  palette: FocusPanelPalette;
  /** ECharts update animation length, in ms. */
  updateDurationMs?: number;
  /** Narrow layout: the rank sidebar is hidden and the label column shrinks. */
  isCompact?: boolean;
};

export const toBarChartRaceFrameOption = (
  input: BarChartRaceInput,
  frame: BarChartRaceFrame,
  { palette, updateDurationMs = 0, isCompact = false }: BarChartRaceOptionContext
): EChartsOption => {
  const labelColumnPx = isCompact ? LABEL_COLUMN_COMPACT_PX : LABEL_COLUMN_PX;
  const rowCount = resolveBarRowCount(input);
  const stableLabels = resolveStableLabels(input);
  const itemsByLabel = new Map(frame.items.map((item) => [item.label, item]));
  /* Rank over every label, not just the top N, so bars that fall out of view keep
   * the bottom of the ladder instead of losing their color. */
  const ranks = resolveFrameRanks(frame, stableLabels.length);
  const rows = stableLabels.map((label) => {
    const item = itemsByLabel.get(label);

    return {
      label,
      item,
      style: resolveBarRankStyle(
        palette,
        ranks.get(label) ?? stableLabels.length,
        input.highlightLabel === label
      )
    };
  });
  const styleByLabel = new Map(rows.map((row) => [row.label, row.style]));

  const data = rows.map((row) => ({
    value: row.item?.value ?? 0,
    itemStyle: {
      color: row.style.bar,
      borderRadius: [0, 3, 3, 0]
    },
    label: {
      color: row.style.value,
      formatter: row.item ? formatBarValue(row.item) : ""
    }
  }));

  return {
    backgroundColor: "transparent",
    animationDuration: 0,
    animationDurationUpdate: updateDurationMs,
    animationEasing: "linear",
    animationEasingUpdate: "linear",
    grid: {
      left: BAR_AREA_INSET_PX + labelColumnPx + LABEL_GAP_PX,
      right: BAR_AREA_INSET_PX + VALUE_GUTTER_PX,
      top: GRID_TOP_PX,
      bottom: GRID_BOTTOM_PX,
      containLabel: false
    },
    xAxis: {
      type: "value",
      max: "dataMax",
      show: false
    },
    yAxis: {
      type: "category",
      data: stableLabels,
      inverse: true,
      max: rowCount - 1,
      animationDuration: 0,
      /* The rank reorder animation defines the shortest readable frame duration, so it
       * reads the same constant the pacing clamp floors on. */
      animationDurationUpdate: MIN_FRAME_DURATION_MS,
      axisLabel: {
        align: "right",
        width: labelColumnPx,
        overflow: "truncate",
        margin: LABEL_GAP_PX,
        color: (label?: string | number) =>
          styleByLabel.get(String(label))?.label ?? palette.textSecondary,
        fontFamily: palette.fontBody,
        fontSize: LABEL_FONT_SIZE_PX,
        fontWeight: 700
      },
      axisLine: { show: false },
      axisTick: { show: false }
    },
    series: [
      {
        type: "bar",
        realtimeSort: true,
        barWidth: BAR_HEIGHT_PX,
        data,
        label: {
          show: true,
          position: "right",
          distance: VALUE_GAP_PX,
          fontFamily: palette.fontDisplay,
          fontSize: VALUE_FONT_SIZE_PX,
          fontWeight: 700
        }
      }
    ],
    tooltip: {
      trigger: "item",
      backgroundColor: palette.surface,
      borderColor: palette.divider,
      textStyle: {
        color: palette.textSecondary,
        fontFamily: palette.fontBody
      }
    },
    textStyle: {
      color: palette.textSecondary,
      fontFamily: palette.fontBody
    }
  };
};
