import type {
  McpUiToolCancelledNotification,
  McpUiToolInputNotification
} from "@modelcontextprotocol/ext-apps";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import {
  BarChartRaceRenderRequestSchema,
  BarChartRaceRenderResultSchema,
  resolvePlaybackPacing,
  type BarChartRaceInput,
  type BarChartRaceRenderResult
} from "../../graphic-core/src";
import { reactive } from "vue";

import { isDeveloperMode } from "./debug-mode";

type BridgePhase =
  | "standalone"
  | "connecting"
  | "waiting"
  | "ready"
  | "cancelled"
  | "error";

/**
 * Which notification produced what is on screen. `toolinput` arrives before the tool
 * runs, so its paint is provisional; `toolresult` confirms it afterwards. One
 * `render_graphic` call delivers both with the same payload, so the source is what
 * tells a duplicate apart from a genuinely new render, and tells a cancellation
 * whether it may drop the display.
 */
type RenderSource = "toolinput" | "toolresult";
type AppErrorCode =
  | "MCP_CONNECTION_FAILED"
  | "TOOL_INPUT_INVALID"
  | "TOOL_EXECUTION_FAILED"
  | "TOOL_RESULT_INVALID"
  | "RUNTIME_ERROR";
type DiagnosticStatus = "info" | "success" | "error";

type ValidationIssue = {
  path: string;
  code: string;
  message: string;
};

type AppErrorState = {
  code: AppErrorCode;
  title: string;
  message: string;
  issues: ValidationIssue[];
};

type DiagnosticEntry = {
  id: number;
  event: string;
  status: DiagnosticStatus;
  detail: string;
  timestamp: string;
};

/** Terminal state that is not a failure, such as a cancelled tool call. */
type NoticeState = {
  title: string;
  message: string;
};

type BridgeState = {
  phase: BridgePhase;
  input: BarChartRaceInput | null;
  error: AppErrorState | null;
  notice: NoticeState | null;
  renderVersion: number;
  debugMode: boolean;
  diagnostics: DiagnosticEntry[];
};

export const bridgeState = reactive<BridgeState>({
  phase: "standalone",
  input: null,
  error: null,
  notice: null,
  renderVersion: 0,
  debugMode: isDeveloperMode,
  diagnostics: []
});

let diagnosticId = 0;
let displayedSource: RenderSource | null = null;

/* Keeps `input` and its source in step: clearing them separately is how the two
 * drift apart and a stale source outlives the render it described. */
const clearDisplayedInput = (): void => {
  bridgeState.input = null;
  displayedSource = null;
};

const addDiagnostic = (
  event: string,
  status: DiagnosticStatus,
  detail: string
): void => {
  bridgeState.diagnostics.push({
    id: (diagnosticId += 1),
    event,
    status,
    detail,
    timestamp: new Date().toISOString()
  });

  if (bridgeState.diagnostics.length > 40) {
    bridgeState.diagnostics.shift();
  }
};

const toValidationIssues = (
  issues: ReadonlyArray<{ code: string; path: PropertyKey[]; message: string }>
): ValidationIssue[] =>
  issues.map((issue) => ({
    path: issue.path.length ? issue.path.map(String).join(".") : "root",
    code: issue.code,
    message: issue.message
  }));

const showError = (error: AppErrorState): void => {
  bridgeState.phase = "error";
  clearDisplayedInput();
  bridgeState.notice = null;
  bridgeState.error = error;
};

const resolveToolError = (result: CallToolResult): string => {
  const message = result.content.find(
    (content): content is Extract<(typeof result.content)[number], { type: "text" }> =>
      content.type === "text"
  );

  return message?.text ?? "The graphic could not be rendered.";
};

const parseTextResult = (
  result: CallToolResult
): { data: BarChartRaceRenderResult | null; issues: ValidationIssue[] } => {
  let issues: ValidationIssue[] = [];

  for (const content of result.content) {
    if (content.type !== "text") {
      continue;
    }

    try {
      const parsedResult = BarChartRaceRenderResultSchema.safeParse(JSON.parse(content.text));

      if (parsedResult.success) {
        return { data: parsedResult.data, issues: [] };
      }

      issues = toValidationIssues(parsedResult.error.issues);
    } catch {
      // Text-only hosts may return a human-readable summary instead of JSON.
    }
  }

  return { data: null, issues };
};

export const beginHostConnection = (): void => {
  bridgeState.phase = "connecting";
  clearDisplayedInput();
  bridgeState.error = null;
  bridgeState.notice = null;
  addDiagnostic("mcp.connection", "info", "Starting the MCP Apps host handshake.");
};

export const markHostConnected = (): void => {
  if (bridgeState.phase === "connecting") {
    bridgeState.phase = "waiting";
  }

  addDiagnostic("mcp.connection", "success", "Connected and waiting for tool data.");
};

export const failHostConnection = (error: unknown): void => {
  const detail = error instanceof Error ? error.message : String(error);
  addDiagnostic("mcp.connection", "error", detail);
  showError({
    code: "MCP_CONNECTION_FAILED",
    title: "Unable to connect",
    message: "The preview could not connect to the MCP host.",
    issues: []
  });
};

/* A requested duration cannot always be honoured: the frame count decides how short or
 * long a playthrough can get. Say so in the diagnostics rather than silently
 * substituting a different tempo. */
const reportPacing = (input: BarChartRaceInput): void => {
  const { playthroughMs, requestedPlaythroughMs } = resolvePlaybackPacing({
    frameCount: input.frames.length,
    durationSeconds: input.durationSeconds
  });
  const appliedSeconds = Math.round(playthroughMs / 1000);

  if (requestedPlaythroughMs === null) {
    addDiagnostic("graphic.pacing", "info", `Paced the playthrough at ${appliedSeconds}s.`);
    return;
  }

  const requestedSeconds = Math.round(requestedPlaythroughMs / 1000);

  addDiagnostic(
    "graphic.pacing",
    "info",
    requestedSeconds === appliedSeconds
      ? `Honoured the requested ${requestedSeconds}s playthrough.`
      : `Requested ${requestedSeconds}s, adjusted to ${appliedSeconds}s for ${input.frames.length} frames.`
  );
};

/* Compares against what is on screen rather than a cached signature: when `input` is
 * null nothing can match, so an error or a reconnect cannot leave a stale guard that
 * suppresses the next render. */
const isAlreadyDisplayed = (input: BarChartRaceInput): boolean =>
  bridgeState.input !== null &&
  JSON.stringify(bridgeState.input) === JSON.stringify(input);

/**
 * `renderVersion` keys the panel, so it must count *renders requested*, not messages
 * received. Bumping it for the `toolresult` that merely confirms what `toolinput`
 * already painted would remount the panel and throw away the frame position, the
 * chosen speed, and a deliberate pause.
 */
const displayInput = (input: BarChartRaceInput, source: RenderSource): void => {
  bridgeState.phase = "ready";
  bridgeState.error = null;
  bridgeState.notice = null;

  if (isAlreadyDisplayed(input)) {
    displayedSource = source;
    addDiagnostic(
      "graphic.render",
      "info",
      `Confirmed by ${source} the payload already on screen; playback kept its position.`
    );
    return;
  }

  displayedSource = source;
  bridgeState.input = input;
  bridgeState.renderVersion += 1;
  addDiagnostic(
    "graphic.render",
    "success",
    `Accepted ${input.frames.length} chart frames from ${source}.`
  );
  reportPacing(input);
};

export const receiveToolInput = (params: McpUiToolInputNotification["params"]): void => {
  addDiagnostic(
    "mcp.toolinput",
    "info",
    `Received arguments with keys: ${Object.keys(params.arguments ?? {}).join(", ") || "none"}.`
  );
  const parsedRequest = BarChartRaceRenderRequestSchema.safeParse(params.arguments);

  if (parsedRequest.success) {
    displayInput(parsedRequest.data.data, "toolinput");
    return;
  }

  const issues = toValidationIssues(parsedRequest.error.issues);
  addDiagnostic("mcp.toolinput", "error", `Validation failed with ${issues.length} issue(s).`);
  showError({
    code: "TOOL_INPUT_INVALID",
    title: "Invalid chart data",
    message: "Some chart fields need to be corrected before the preview can be rendered.",
    issues
  });
};

export const receiveToolResult = (result: CallToolResult): void => {
  addDiagnostic(
    "mcp.toolresult",
    "info",
    `Received result: structured=${result.structuredContent ? "yes" : "no"}, content=${result.content.length}.`
  );

  if (result.isError) {
    const message = resolveToolError(result);
    addDiagnostic("mcp.toolresult", "error", message);
    showError({
      code: "TOOL_EXECUTION_FAILED",
      title: "Unable to render graphic",
      message,
      issues: []
    });
    return;
  }

  const structuredResult = BarChartRaceRenderResultSchema.safeParse(result.structuredContent);
  const textResult = structuredResult.success
    ? { data: null, issues: [] }
    : parseTextResult(result);
  const parsedResult = structuredResult.success ? structuredResult.data : textResult.data;

  if (!parsedResult) {
    if (bridgeState.input) {
      addDiagnostic(
        "mcp.toolresult",
        "info",
        "Ignored an invalid result because valid tool input is already displayed."
      );
      return;
    }

    const issues = structuredResult.success
      ? []
      : [...toValidationIssues(structuredResult.error.issues), ...textResult.issues];
    addDiagnostic(
      "mcp.toolresult",
      "error",
      `No valid render payload was found; ${issues.length} validation issue(s).`
    );
    showError({
      code: "TOOL_RESULT_INVALID",
      title: "Invalid render result",
      message: "The MCP host returned data that does not match the bar chart contract.",
      issues
    });
    return;
  }

  addDiagnostic(
    "mcp.toolresult",
    "success",
    structuredResult.success
      ? "Validated structuredContent."
      : "Validated the JSON TextContent fallback."
  );
  displayInput(parsedResult.data, "toolresult");
};

/**
 * A cancellation carries only a reason, never a call id, so it is read as applying to
 * the call in flight. A `toolinput` paint belongs to that call and must go; a
 * `toolresult` render already completed and a later cancellation cannot invalidate it.
 */
export const receiveToolCancelled = (
  params: McpUiToolCancelledNotification["params"]
): void => {
  const reason = params.reason?.trim();
  const detail = reason ? `Tool call cancelled: ${reason}.` : "Tool call cancelled.";

  addDiagnostic("mcp.toolcancelled", "info", detail);

  if (displayedSource === "toolresult") {
    addDiagnostic(
      "mcp.toolcancelled",
      "info",
      "Kept the completed render already on screen."
    );
    return;
  }

  bridgeState.phase = "cancelled";
  clearDisplayedInput();
  bridgeState.error = null;
  bridgeState.notice = {
    title: "Render cancelled",
    message: reason
      ? `The chart request was cancelled (${reason}).`
      : "The chart request was cancelled before it finished."
  };
};

export const reportRuntimeError = (error: unknown, source: string): void => {
  const resolvedError = error instanceof Error ? error : new Error(String(error));
  const detail = bridgeState.debugMode
    ? `${source}: ${resolvedError.stack ?? resolvedError.message}`
    : `${source}: ${resolvedError.message}`;

  addDiagnostic("app.runtime", "error", detail);
  showError({
    code: "RUNTIME_ERROR",
    title: "Unable to display chart",
    message: "The chart encountered an unexpected rendering error.",
    issues: []
  });
};
