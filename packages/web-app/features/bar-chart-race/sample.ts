import type {
  BarChartRaceFrameItem,
  BarChartRaceInput
} from "../../../graphic-core/src";

type AppDownloadSeries = {
  label: string;
  start: number;
  dailyGrowth: number;
  boosts: Record<number, number>;
};

const appDownloadSeries: AppDownloadSeries[] = [
  {
    label: "PhotoPro",
    start: 12000,
    dailyGrowth: 1850,
    boosts: {
      6: 1800,
      13: 2600,
      21: 3200
    }
  },
  {
    label: "ChatFlow",
    start: 9800,
    dailyGrowth: 2050,
    boosts: {
      8: 2400,
      16: 3600,
      25: 4200
    }
  },
  {
    label: "Foodly",
    start: 6200,
    dailyGrowth: 2250,
    boosts: {
      5: 3000,
      14: 4300,
      24: 3900
    }
  },
  {
    label: "MapGo",
    start: 7400,
    dailyGrowth: 1480,
    boosts: {
      10: 1800,
      20: 2100,
      29: 2600
    }
  },
  {
    label: "RunTrack",
    start: 4100,
    dailyGrowth: 1760,
    boosts: {
      7: 2200,
      18: 3400,
      26: 2800
    }
  },
  {
    label: "NoteNest",
    start: 3300,
    dailyGrowth: 1280,
    boosts: {
      9: 1500,
      17: 1900,
      28: 2400
    }
  }
];

const formatDate = (day: number) => `2026-07-${String(day).padStart(2, "0")}`;

const formatDownloads = (value: number) => `${(value / 1000).toFixed(1)}K`;

const resolveValueForDay = (series: AppDownloadSeries, day: number): number => {
  const baseValue = series.start + series.dailyGrowth * (day - 1);
  const accumulatedBoost = Object.entries(series.boosts).reduce((total, [boostDay, boostValue]) => {
    return day >= Number(boostDay) ? total + boostValue : total;
  }, 0);
  const weeklyVariation = Math.round(Math.sin(day * 0.85 + series.label.length) * 360);

  return Math.max(0, baseValue + accumulatedBoost + weeklyVariation);
};

const createFrameItems = (day: number): BarChartRaceFrameItem[] =>
  appDownloadSeries.map((series) => {
    const value = resolveValueForDay(series, day);

    return {
      label: series.label,
      value,
      displayValue: formatDownloads(value)
    };
  });

export const barChartRaceSampleInput: BarChartRaceInput = {
  title: "App Downloads by Day",
  subtitle: "July 2026",
  timeAxis: "day",
  unit: "downloads",
  summary: "Foodly overtook PhotoPro late in the month after three straight weeks of gains, while ChatFlow held second place throughout.",
  topN: 6,
  theme: "dark",
  highlightLabel: "PhotoPro",
  frames: Array.from({ length: 31 }, (_, index) => {
    const day = index + 1;

    return {
      timestamp: formatDate(day),
      items: createFrameItems(day)
    };
  })
};
