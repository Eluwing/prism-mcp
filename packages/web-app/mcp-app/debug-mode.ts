/* Guarded so the bridge stays importable outside a browser, which is what lets the
 * MCP notification flow be unit tested without a DOM. */
const queryDebugValue =
  typeof window === "undefined"
    ? null
    : new URLSearchParams(window.location.search).get("debug");

export const isDeveloperMode =
  import.meta.env.DEV ||
  import.meta.env.VITE_PRISM_DEBUG === "true" ||
  queryDebugValue === "1" ||
  queryDebugValue === "true";
