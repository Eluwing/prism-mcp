import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { createPrismMcpServer } from "../server.js";

describe("render_graphic tool", () => {
  let server: ReturnType<typeof createPrismMcpServer>;
  let client: Client;

  beforeEach(async () => {
    server = createPrismMcpServer();
    client = new Client({ name: "prism-mcp-test", version: "1.0.0" });
    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();

    await server.connect(serverTransport);
    await client.connect(clientTransport);
  });

  afterEach(async () => {
    await client.close();
    await server.close();
  });

  it("does not advertise an incompatible output schema", async () => {
    const result = await client.listTools();
    const tool = result.tools.find(({ name }) => name === "render_graphic");

    expect(tool).toBeDefined();
    expect(tool?.outputSchema).toBeUndefined();
  });

  it("returns structured content without an advertised output schema", async () => {
    const result = await client.callTool({
      name: "render_graphic",
      arguments: {
        template: "bar_chart_race",
        output: "webpage",
        data: {
          title: "Revenue",
          timeAxis: "Year",
          frames: [
            {
              timestamp: "2025",
              items: [{ label: "Prism", value: 100 }]
            }
          ]
        }
      }
    });

    expect(result.isError).not.toBe(true);
    expect(result.structuredContent).toMatchObject({
      type: "graphic_render",
      status: "ready",
      template: "bar_chart_race",
      output: "webpage",
      title: "Revenue"
    });
    expect(result.content).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          type: "text"
        })
      ])
    );
  });
});
