import { beforeEach, describe, expect, it } from "vitest";

import {
  beginHostConnection,
  bridgeState,
  receiveToolCancelled,
  receiveToolInput,
  receiveToolResult
} from "./bridge";
import type { BarChartRaceInput } from "../../graphic-core/src";

const buildInput = (title: string): BarChartRaceInput => ({
  title,
  timeAxis: "day",
  topN: 6,
  theme: "dark",
  frames: [
    { timestamp: "2026-07-01", items: [{ label: "PhotoPro", value: 1200 }] },
    { timestamp: "2026-07-02", items: [{ label: "PhotoPro", value: 1400 }] }
  ]
});

const toolInputParams = (input: BarChartRaceInput) => ({
  arguments: { template: "bar_chart_race", data: input, output: "webpage" }
});

const buildResult = (input: BarChartRaceInput) => ({
  type: "graphic_render",
  status: "ready",
  template: "bar_chart_race",
  output: "webpage",
  title: input.title,
  theme: input.theme,
  uiResourceUri: "ui://prism/bar-chart-race",
  data: input,
  pacing: {
    playthroughMs: 3000,
    frameDurationMs: 3000
  }
});

/* Mirrors what the server sends: a prose block, then the serialized payload. */
const toolResult = (input: BarChartRaceInput) => {
  const result = buildResult(input);

  return {
    content: [
      { type: "text" as const, text: `Rendered "${input.title}" as a bar chart race.` },
      { type: "text" as const, text: JSON.stringify(result) }
    ],
    structuredContent: result
  };
};

describe("bridge render flow", () => {
  beforeEach(() => {
    beginHostConnection();
  });

  it("counts one render when toolresult confirms what toolinput painted", () => {
    const input = buildInput("App Downloads by Day");
    const before = bridgeState.renderVersion;

    receiveToolInput(toolInputParams(input));
    const afterInput = bridgeState.renderVersion;

    receiveToolResult(toolResult(input));

    expect(afterInput - before).toBe(1);
    // The confirmation must not remount the panel: no second key change.
    expect(bridgeState.renderVersion - before).toBe(1);
    expect(bridgeState.phase).toBe("ready");
    expect(bridgeState.input?.title).toBe("App Downloads by Day");
  });

  it("counts a second render when the payload genuinely differs", () => {
    const before = bridgeState.renderVersion;

    receiveToolInput(toolInputParams(buildInput("First")));
    receiveToolResult(toolResult(buildInput("Second")));

    expect(bridgeState.renderVersion - before).toBe(2);
    expect(bridgeState.input?.title).toBe("Second");
  });

  it("renders again after an error cleared the display, even with the same payload", () => {
    const input = buildInput("App Downloads by Day");

    receiveToolInput(toolInputParams(input));
    expect(bridgeState.input).not.toBeNull();

    receiveToolResult({ content: [{ type: "text" as const, text: "boom" }], isError: true });
    expect(bridgeState.input).toBeNull();
    expect(bridgeState.phase).toBe("error");

    const before = bridgeState.renderVersion;
    receiveToolResult(toolResult(input));

    expect(bridgeState.renderVersion - before).toBe(1);
    expect(bridgeState.error).toBeNull();
    expect(bridgeState.input?.title).toBe("App Downloads by Day");
  });
});

describe("bridge cancellation", () => {
  beforeEach(() => {
    beginHostConnection();
  });

  it("drops a provisional toolinput paint", () => {
    receiveToolInput(toolInputParams(buildInput("Provisional")));
    expect(bridgeState.input).not.toBeNull();

    receiveToolCancelled({ reason: "user action" });

    expect(bridgeState.input).toBeNull();
    expect(bridgeState.phase).toBe("cancelled");
    expect(bridgeState.error).toBeNull();
    expect(bridgeState.notice?.message).toContain("user action");
  });

  it("keeps a completed toolresult render", () => {
    const input = buildInput("Completed");

    receiveToolInput(toolInputParams(input));
    receiveToolResult(toolResult(input));

    receiveToolCancelled({});

    expect(bridgeState.input?.title).toBe("Completed");
    expect(bridgeState.phase).toBe("ready");
    expect(bridgeState.notice).toBeNull();
  });

  it("reports a cancellation that arrives with nothing on screen", () => {
    receiveToolCancelled({ reason: "timeout" });

    expect(bridgeState.input).toBeNull();
    expect(bridgeState.phase).toBe("cancelled");
    expect(bridgeState.notice?.title).toBe("Render cancelled");
  });
});

describe("bridge text fallback", () => {
  beforeEach(() => {
    beginHostConnection();
  });

  it("recovers the payload from the JSON block when structuredContent is missing", () => {
    const input = buildInput("Text only host");
    const { content } = toolResult(input);
    const before = bridgeState.renderVersion;

    // A host that drops structuredContent from UI notifications: the leading prose block
    // must not stop the parser from reaching the JSON one behind it.
    receiveToolResult({ content });

    expect(bridgeState.renderVersion - before).toBe(1);
    expect(bridgeState.phase).toBe("ready");
    expect(bridgeState.input?.title).toBe("Text only host");
  });

  it("errors rather than rendering when the JSON block is absent", () => {
    receiveToolResult({
      content: [{ type: "text" as const, text: "Rendered something, but no payload." }]
    });

    expect(bridgeState.input).toBeNull();
    expect(bridgeState.error?.code).toBe("TOOL_RESULT_INVALID");
  });
});
