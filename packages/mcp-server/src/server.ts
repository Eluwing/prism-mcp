import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";

import {
  BAR_CHART_RACE_RESOURCE_URI,
  registerBarChartRaceAppResource
} from "./mcp-app.js";
import { registerRenderGraphicTool } from "./tools/render-graphic.js";

export const createPrismMcpServer = (): McpServer => {
  const server = new McpServer({
    name: "prism-mcp",
    version: "0.1.0"
  });

  registerBarChartRaceAppResource(server);
  registerRenderGraphicTool(server, BAR_CHART_RACE_RESOURCE_URI);

  return server;
};
