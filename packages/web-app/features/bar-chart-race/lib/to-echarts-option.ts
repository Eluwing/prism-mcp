import type { EChartsOption } from "echarts";
import type {
  BarChartRaceFrame,
  BarChartRaceFrameItem,
  BarChartRaceInput
} from "../../../../graphic-core/src";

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

const formatChartValue = (value: number, unit?: string): string => {
  const formattedValue = Math.round(value).toLocaleString();

  return unit ? `${formattedValue} ${unit}` : formattedValue;
};

const resolveLabelValue = (params: { data?: unknown; value?: unknown }): number => {
  if (typeof params.value === "number") {
    return params.value;
  }

  if (Array.isArray(params.value) && typeof params.value[1] === "number") {
    return params.value[1];
  }

  if (params.data && typeof params.data === "object" && "value" in params.data) {
    const value = params.data.value;

    if (typeof value === "number") {
      return value;
    }
  }

  return 0;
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

export const toBarChartRaceFrameOption = (
  input: BarChartRaceInput,
  frame: BarChartRaceFrame,
  updateDurationMs = 0
): EChartsOption => {
  const isDark = input.theme === "dark";
  const stableLabels = resolveStableLabels(input);
  const source = frame.items.map((item) => ({
    label: item.label,
    value: item.value,
    isHighlighted: input.highlightLabel === item.label
  }));

  return {
    backgroundColor: "transparent",
    dataset: {
      dimensions: ["label", "value", "isHighlighted"],
      source
    },
    animationDuration: 0,
    animationDurationUpdate: updateDurationMs,
    animationEasing: "linear",
    animationEasingUpdate: "linear",
    grid: {
      left: 12,
      right: 112,
      top: 18,
      bottom: 18,
      containLabel: true
    },
    xAxis: {
      type: "value",
      max: "dataMax",
      axisLabel: {
        color: isDark ? "#94a3b8" : "#475569",
        formatter: (value: number) => Math.round(value).toLocaleString()
      },
      axisLine: { show: false },
      axisTick: { show: false },
      splitLine: {
        lineStyle: {
          color: isDark ? "rgba(148, 163, 184, 0.12)" : "rgba(148, 163, 184, 0.2)"
        }
      }
    },
    yAxis: {
      type: "category",
      data: stableLabels,
      inverse: true,
      max: Math.max(input.topN - 1, 0),
      animationDuration: 0,
      animationDurationUpdate: 300,
      axisLabel: {
        color: isDark ? "#e2e8f0" : "#0f172a",
        fontWeight: 700,
        fontSize: 13
      },
      axisLine: { show: false },
      axisTick: { show: false }
    },
    series: [
      {
        type: "bar",
        realtimeSort: true,
        encode: {
          x: "value",
          y: "label"
        },
        label: {
          show: true,
          position: "right",
          valueAnimation: true,
          color: isDark ? "#f8fafc" : "#0f172a",
          fontWeight: 700,
          formatter: (params: { data?: unknown; value?: unknown }) =>
            formatChartValue(resolveLabelValue(params), input.unit)
        },
        barCategoryGap: "34%",
        itemStyle: {
          borderRadius: [0, 8, 8, 0],
          color: (params: { data?: unknown }) => {
            const data = params.data as { isHighlighted?: boolean } | null | undefined;

            return data?.isHighlighted ? "#22d3ee" : "#8b5cf6";
          }
        }
      }
    ],
    tooltip: {
      trigger: "item",
      backgroundColor: isDark ? "#020617" : "#ffffff",
      borderColor: isDark ? "rgba(148, 163, 184, 0.24)" : "rgba(15, 23, 42, 0.12)",
      textStyle: {
        color: isDark ? "#e2e8f0" : "#0f172a"
      }
    },
    textStyle: {
      color: isDark ? "#e2e8f0" : "#0f172a",
      fontFamily:
        'Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
    }
  };
};

export const toBarChartRaceOption = (
  input: BarChartRaceInput,
  frameIndex: number,
  updateDurationMs = 3000
): EChartsOption => {
  const frame = resolveBarChartRaceFrame(input, frameIndex);

  return toBarChartRaceFrameOption(input, frame, updateDurationMs);
};
