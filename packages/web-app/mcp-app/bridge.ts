import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import {
  BarChartRaceRenderResultSchema,
  type BarChartRaceInput
} from "../../graphic-core/src";
import { reactive } from "vue";

type BridgePhase = "standalone" | "connecting" | "waiting" | "ready" | "error";

type BridgeState = {
  phase: BridgePhase;
  input: BarChartRaceInput | null;
  error: string | null;
  renderVersion: number;
};

export const bridgeState = reactive<BridgeState>({
  phase: "standalone",
  input: null,
  error: null,
  renderVersion: 0
});

const resolveToolError = (result: CallToolResult): string => {
  const message = result.content.find(
    (content): content is Extract<(typeof result.content)[number], { type: "text" }> =>
      content.type === "text"
  );

  return message?.text ?? "The graphic could not be rendered.";
};

export const beginHostConnection = (): void => {
  bridgeState.phase = "connecting";
  bridgeState.input = null;
  bridgeState.error = null;
};

export const markHostConnected = (): void => {
  if (bridgeState.phase === "connecting") {
    bridgeState.phase = "waiting";
  }
};

export const failHostConnection = (error: unknown): void => {
  bridgeState.phase = "error";
  bridgeState.input = null;
  bridgeState.error = error instanceof Error ? error.message : String(error);
};

export const receiveToolResult = (result: CallToolResult): void => {
  if (result.isError) {
    bridgeState.phase = "error";
    bridgeState.input = null;
    bridgeState.error = resolveToolError(result);
    return;
  }

  const parsedResult = BarChartRaceRenderResultSchema.safeParse(result.structuredContent);

  if (!parsedResult.success) {
    bridgeState.phase = "error";
    bridgeState.input = null;
    bridgeState.error = "The render result did not contain valid bar chart race data.";
    return;
  }

  bridgeState.phase = "ready";
  bridgeState.input = parsedResult.data.data;
  bridgeState.error = null;
  bridgeState.renderVersion += 1;
};
