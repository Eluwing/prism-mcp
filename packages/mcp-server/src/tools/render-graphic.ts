import { registerAppTool } from "@modelcontextprotocol/ext-apps/server";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import {
  BarChartRaceRenderRequestSchema,
  BarChartRaceRenderResultSchema,
  describeBarChartRaceRender,
  normalizeBarChartRaceInput,
  resolvePlaybackPacing
} from "@prism-mcp/graphic-core";

export const registerRenderGraphicTool = (server: McpServer, resourceUri: string): void => {
  registerAppTool(
    server,
    "render_graphic",
    {
      title: "Render Graphic",
      description:
        "Validate bar chart race data and display it as an interactive MCP App preview.",
      inputSchema: BarChartRaceRenderRequestSchema.shape,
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
      const pacing = resolvePlaybackPacing({
        frameCount: normalizedData.frames.length,
        durationSeconds: normalizedData.durationSeconds
      });
      const result = BarChartRaceRenderResultSchema.parse({
        type: "graphic_render",
        status: "ready",
        template,
        output,
        title: normalizedData.title,
        theme: normalizedData.theme,
        uiResourceUri: resourceUri,
        data: normalizedData,
        pacing: {
          /* Rounded for the wire: sub-millisecond precision means nothing to a consumer,
           * and a bare float reads as noise. */
          ...(normalizedData.durationSeconds === undefined
            ? {}
            : { requestedSeconds: normalizedData.durationSeconds }),
          playthroughMs: Math.round(pacing.playthroughMs),
          frameDurationMs: Math.round(pacing.frameDurationMs)
        }
      });

      return {
        /* The prose block comes first so a host that surfaces only the leading item
         * shows something readable. The serialized JSON stays for hosts that drop
         * `structuredContent` from UI notifications; the MCP App tries every text item,
         * so the extra block does not disturb that fallback. */
        content: [
          {
            type: "text",
            text: describeBarChartRaceRender(normalizedData)
          },
          {
            type: "text",
            text: JSON.stringify(result)
          }
        ],
        structuredContent: result
      };
    }
  );
};
