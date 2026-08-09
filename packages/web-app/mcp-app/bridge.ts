import type { McpUiToolInputNotification } from "@modelcontextprotocol/ext-apps";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import {
  BarChartRaceRenderRequestSchema,
  BarChartRaceRenderResultSchema,
  type BarChartRaceInput,
  type BarChartRaceRenderResult
} from "../../graphic-core/src";
import { reactive } from "vue";

import { isDeveloperMode } from "./debug-mode";

type BridgePhase = "standalone" | "connecting" | "waiting" | "ready" | "error";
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

type BridgeState = {
  phase: BridgePhase;
  input: BarChartRaceInput | null;
  error: AppErrorState | null;
  renderVersion: number;
  debugMode: boolean;
  diagnostics: DiagnosticEntry[];
};

export const bridgeState = reactive<BridgeState>({
  phase: "standalone",
  input: null,
  error: null,
  renderVersion: 0,
  debugMode: isDeveloperMode,
  diagnostics: []
});

let diagnosticId = 0;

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
  bridgeState.input = null;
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
  bridgeState.input = null;
  bridgeState.error = null;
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

const displayInput = (input: BarChartRaceInput): void => {
  bridgeState.phase = "ready";
  bridgeState.input = input;
  bridgeState.error = null;
  bridgeState.renderVersion += 1;
  addDiagnostic("graphic.render", "success", `Accepted ${input.frames.length} chart frames.`);
};

export const receiveToolInput = (params: McpUiToolInputNotification["params"]): void => {
  addDiagnostic(
    "mcp.toolinput",
    "info",
    `Received arguments with keys: ${Object.keys(params.arguments ?? {}).join(", ") || "none"}.`
  );
  const parsedRequest = BarChartRaceRenderRequestSchema.safeParse(params.arguments);

  if (parsedRequest.success) {
    displayInput(parsedRequest.data.data);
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
  displayInput(parsedResult.data);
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
