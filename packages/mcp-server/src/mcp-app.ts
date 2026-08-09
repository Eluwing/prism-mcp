import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

import {
  registerAppResource,
  RESOURCE_MIME_TYPE
} from "@modelcontextprotocol/ext-apps/server";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";

export const BAR_CHART_RACE_RESOURCE_URI = "ui://prism/bar-chart-race";

const workspaceAppBundlePath = fileURLToPath(
  new URL("../../web-app/dist/mcp-app/index.html", import.meta.url)
);

const readAppBundle = async (): Promise<string> => {
  const configuredPath = process.env.PRISM_MCP_APP_PATH?.trim();
  const candidatePaths = [
    configuredPath,
    fileURLToPath(new URL("../assets/bar-chart-race.html", import.meta.url)),
    workspaceAppBundlePath
  ].filter((path): path is string => Boolean(path));

  const failures: string[] = [];

  for (const candidatePath of candidatePaths) {
    try {
      return await readFile(candidatePath, "utf8");
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      failures.push(`${candidatePath}: ${reason}`);
    }
  }

  throw new Error(
    `MCP App bundle is unavailable. Run \"npm run build:mcp-app -w @prism-mcp/web-app\" first. Tried: ${failures.join(" | ")}`
  );
};

export const registerBarChartRaceAppResource = (server: McpServer): void => {
  registerAppResource(
    server,
    "bar-chart-race-app",
    BAR_CHART_RACE_RESOURCE_URI,
    {
      title: "Prism Bar Chart Race",
      description: "Interactive bar chart race preview for Prism MCP.",
      mimeType: RESOURCE_MIME_TYPE
    },
    async () => ({
      contents: [
        {
          uri: BAR_CHART_RACE_RESOURCE_URI,
          mimeType: RESOURCE_MIME_TYPE,
          text: await readAppBundle()
        }
      ]
    })
  );
};
