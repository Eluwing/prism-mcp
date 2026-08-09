const queryDebugValue = new URLSearchParams(window.location.search).get("debug");

export const isDeveloperMode =
  import.meta.env.DEV ||
  import.meta.env.VITE_PRISM_DEBUG === "true" ||
  queryDebugValue === "1" ||
  queryDebugValue === "true";
