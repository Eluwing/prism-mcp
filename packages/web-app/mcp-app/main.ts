import { App as McpApp } from "@modelcontextprotocol/ext-apps";
import { createApp } from "vue";

import App from "./App.vue";
import {
  beginHostConnection,
  failHostConnection,
  markHostConnected,
  receiveToolInput,
  receiveToolResult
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

  return app;
};

const isEmbedded = window.parent !== window;
const mcpApp = isEmbedded ? createMcpApp() : null;

if (mcpApp) {
  beginHostConnection();
}

createApp(App).mount("#app");

if (mcpApp) {
  mcpApp
    .connect()
    .then(markHostConnected)
    .catch((error: unknown) => {
      failHostConnection(error);
      console.error("Failed to connect Prism MCP App to its host.", error);
    });
}
