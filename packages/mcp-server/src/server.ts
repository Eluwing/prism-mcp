import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";

import { registerBarChartRaceApp } from "./mcp-app.js";

export const createPrismMcpServer = (): McpServer => {
  const server = new McpServer({
    name: "prism-mcp",
    version: "0.1.0"
  });

  registerBarChartRaceApp(server);

  return server;
};
