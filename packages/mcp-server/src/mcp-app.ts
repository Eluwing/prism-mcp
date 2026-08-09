import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

import {
  registerAppResource,
  registerAppTool,
  RESOURCE_MIME_TYPE
} from "@modelcontextprotocol/ext-apps/server";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

export const BAR_CHART_RACE_RESOURCE_URI = "ui://prism/bar-chart-race";

const appBundlePath = fileURLToPath(
  new URL("../../web-app/dist/mcp-app/index.html", import.meta.url)
);

const renderGraphicInputSchema = {
  template: z.literal("bar_chart_race").default("bar_chart_race"),
  output: z.literal("webpage").default("webpage")
};

const readAppBundle = async (): Promise<string> => {
  try {
    return await readFile(appBundlePath, "utf8");
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);

    throw new Error(
      `MCP App bundle is unavailable. Run \"npm run build:mcp-app -w @prism-mcp/web-app\" first. ${reason}`
    );
  }
};

export const registerBarChartRaceApp = (server: McpServer): void => {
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

  registerAppTool(
    server,
    "render_graphic",
    {
      title: "Render Graphic",
      description: "Open the Prism bar chart race preview in an MCP Apps-capable host.",
      inputSchema: renderGraphicInputSchema,
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false
      },
      _meta: {
        ui: {
          resourceUri: BAR_CHART_RACE_RESOURCE_URI
        }
      }
    },
    async ({ template }) => ({
      content: [
        {
          type: "text",
          text: `Opened the ${template} preview.`
        }
      ],
      structuredContent: {
        type: "web_preview",
        status: "ready",
        template,
        title: "Bar Chart Race Preview",
        uiResourceUri: BAR_CHART_RACE_RESOURCE_URI
      }
    })
  );
};
