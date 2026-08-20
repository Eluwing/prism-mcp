import { App as McpApp } from "@modelcontextprotocol/ext-apps";
import { createApp } from "vue";

import App from "./App.vue";
import {
  beginHostConnection,
  failHostConnection,
  markHostConnected,
  receiveToolCancelled,
  receiveToolInput,
  receiveToolResult,
  reportRuntimeError
} from "./bridge";
import "./styles.css";

const createMcpApp = (): McpApp => {
  const app = new McpApp(
    {
      name: "prism-bar-chart-race",
      version: "0.1.0"
    },
    {},
    { autoResize: true }
  );

  app.addEventListener("toolinput", receiveToolInput);
  app.addEventListener("toolresult", receiveToolResult);
  app.addEventListener("toolcancelled", receiveToolCancelled);

  return app;
};

const isEmbedded = window.parent !== window;
const mcpApp = isEmbedded ? createMcpApp() : null;

if (mcpApp) {
  beginHostConnection();
}

const vueApp = createApp(App);

vueApp.config.errorHandler = (error, _instance, info) => {
  reportRuntimeError(error, `Vue: ${info}`);
};

window.addEventListener("error", (event) => {
  reportRuntimeError(event.error ?? event.message, "window.error");
});

window.addEventListener("unhandledrejection", (event) => {
  reportRuntimeError(event.reason, "window.unhandledrejection");
});

vueApp.mount("#app");

if (mcpApp) {
  mcpApp
    .connect()
    .then(markHostConnected)
    .catch((error: unknown) => {
      failHostConnection(error);
      console.error("Failed to connect Prism MCP App to its host.", error);
    });
}
