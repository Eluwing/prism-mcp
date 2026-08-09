import type { McpUiToolInputNotification } from "@modelcontextprotocol/ext-apps";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import {
  BarChartRaceRenderRequestSchema,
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

const parseTextResult = (result: CallToolResult) => {
  for (const content of result.content) {
    if (content.type !== "text") {
      continue;
    }

    try {
      const parsedResult = BarChartRaceRenderResultSchema.safeParse(JSON.parse(content.text));

      if (parsedResult.success) {
        return parsedResult.data;
      }
    } catch {
      // Text-only hosts may return a human-readable summary instead of JSON.
    }
  }

  return null;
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

const displayInput = (input: BarChartRaceInput): void => {
  bridgeState.phase = "ready";
  bridgeState.input = input;
  bridgeState.error = null;
  bridgeState.renderVersion += 1;
};

export const receiveToolInput = (params: McpUiToolInputNotification["params"]): void => {
  const parsedRequest = BarChartRaceRenderRequestSchema.safeParse(params.arguments);

  if (parsedRequest.success) {
    displayInput(parsedRequest.data.data);
  }
};

export const receiveToolResult = (result: CallToolResult): void => {
  if (result.isError) {
    bridgeState.phase = "error";
    bridgeState.input = null;
    bridgeState.error = resolveToolError(result);
    return;
  }

  const structuredResult = BarChartRaceRenderResultSchema.safeParse(result.structuredContent);
  const parsedResult = structuredResult.success ? structuredResult.data : parseTextResult(result);

  if (!parsedResult) {
    if (bridgeState.input) {
      return;
    }

    bridgeState.phase = "error";
    bridgeState.input = null;
    bridgeState.error = "The render result did not contain valid bar chart race data.";
    return;
  }

  displayInput(parsedResult.data);
};
