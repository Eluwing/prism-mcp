import { App as McpApp } from "@modelcontextprotocol/ext-apps";
import { createApp } from "vue";

import App from "./App.vue";
import "./styles.css";

createApp(App).mount("#app");

const connectToMcpHost = async (): Promise<void> => {
  if (window.parent === window) {
    return;
  }

  const app = new McpApp(
    {
      name: "prism-bar-chart-race",
      version: "0.1.0"
    },
    {},
    { autoResize: true }
  );

  await app.connect();
};

connectToMcpHost().catch((error: unknown) => {
  console.error("Failed to connect Prism MCP App to its host.", error);
});
