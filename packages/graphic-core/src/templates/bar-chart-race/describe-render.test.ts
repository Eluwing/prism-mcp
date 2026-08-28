import { describe, expect, it } from "vitest";

import { describeBarChartRaceRender } from "./describe-render";
import type { BarChartRaceInput } from "./types";

const buildInput = (
  frameCount: number,
  durationSeconds?: number
): BarChartRaceInput => ({
  title: "App Downloads by Day",
  timeAxis: "day",
  topN: 6,
  theme: "dark",
  ...(durationSeconds === undefined ? {} : { durationSeconds }),
  frames: Array.from({ length: frameCount }, (_, index) => ({
    timestamp: `2026-07-${String(index + 1).padStart(2, "0")}`,
    items: [{ label: "PhotoPro", value: 1000 + index }]
  }))
});

describe("describeBarChartRaceRender", () => {
  it("states the applied tempo when the caller asked for nothing", () => {
    const summary = describeBarChartRaceRender(buildInput(31));

    expect(summary).toContain('"App Downloads by Day"');
    expect(summary).toContain("31 frames");
    expect(summary).toContain("paced at 90s");
    expect(summary).not.toContain("requested");
  });

  it("stays quiet when the request was honoured exactly", () => {
    const summary = describeBarChartRaceRender(buildInput(31, 30));

    expect(summary).toContain("paced at 30s");
    expect(summary).not.toContain("requested");
  });

  it("explains a request that was too fast and names the caller's lever", () => {
    const summary = describeBarChartRaceRender(buildInput(240, 5));

    expect(summary).toContain("paced at 72s");
    expect(summary).toContain("requested 5s was not possible");
    expect(summary).toContain("cannot play faster");
    // Frame count is the only thing the caller can change to get a shorter race.
    expect(summary).toContain("Send fewer frames");
  });

  it("explains a request that was too slow", () => {
    const summary = describeBarChartRaceRender(buildInput(2, 600));

    expect(summary).toContain("paced at 6s");
    expect(summary).toContain("requested 600s was capped");
    expect(summary).toContain("Send more frames");
  });

  it("says a single frame does not animate rather than quoting a duration", () => {
    const summary = describeBarChartRaceRender(buildInput(1));

    expect(summary).toContain("does not animate");
    expect(summary).not.toContain("paced at");
  });
});
