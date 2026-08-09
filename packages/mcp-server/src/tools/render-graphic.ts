import { registerAppTool } from "@modelcontextprotocol/ext-apps/server";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import {
  BarChartRaceInputSchema,
  BarChartRaceRenderResultSchema,
  normalizeBarChartRaceInput
} from "@prism-mcp/graphic-core";
import { z } from "zod";

const renderGraphicInputSchema = {
  template: z.literal("bar_chart_race").default("bar_chart_race"),
  data: BarChartRaceInputSchema,
  output: z.literal("webpage").default("webpage")
};

export const registerRenderGraphicTool = (server: McpServer, resourceUri: string): void => {
  registerAppTool(
    server,
    "render_graphic",
    {
      title: "Render Graphic",
      description:
        "Validate bar chart race data and display it as an interactive MCP App preview.",
      inputSchema: renderGraphicInputSchema,
      outputSchema: BarChartRaceRenderResultSchema.shape,
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false
      },
      _meta: {
        ui: {
          resourceUri
        }
      }
    },
    async ({ data, output, template }) => {
      const normalizedData = normalizeBarChartRaceInput(data);
      const result = BarChartRaceRenderResultSchema.parse({
        type: "graphic_render",
        status: "ready",
        template,
        output,
        title: normalizedData.title,
        theme: normalizedData.theme,
        uiResourceUri: resourceUri,
        data: normalizedData
      });

      return {
        content: [
          {
            type: "text",
            text: `Rendered ${result.title} as an interactive bar chart race.`
          }
        ],
        structuredContent: result
      };
    }
  );
};
