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

  it("advertises durationSeconds with its bounds and guidance", async () => {
    const result = await client.listTools();
    const tool = result.tools.find(({ name }) => name === "render_graphic");
    const data = tool?.inputSchema.properties as
      | { data?: { properties?: Record<string, Record<string, unknown>>; required?: string[] } }
      | undefined;
    const durationSeconds = data?.data?.properties?.durationSeconds;

    // The tuning field is useless to a caller that cannot see its range or purpose.
    expect(durationSeconds).toMatchObject({ type: "integer", minimum: 5, maximum: 600 });
    expect(String(durationSeconds?.description)).toContain("seconds");
    expect(data?.data?.required ?? []).not.toContain("durationSeconds");
  });

  it("accepts a tuned duration and echoes it back", async () => {
    const result = await client.callTool({
      name: "render_graphic",
      arguments: {
        template: "bar_chart_race",
        output: "webpage",
        data: {
          title: "Revenue",
          timeAxis: "Year",
          durationSeconds: 45,
          frames: [
            { timestamp: "2025", items: [{ label: "Prism", value: 100 }] },
            { timestamp: "2026", items: [{ label: "Prism", value: 140 }] }
          ]
        }
      }
    });

    expect(result.isError).not.toBe(true);
    expect(result.structuredContent).toMatchObject({ data: { durationSeconds: 45 } });
  });

  it("rejects a duration outside the supported range", async () => {
    const result = await client.callTool({
      name: "render_graphic",
      arguments: {
        template: "bar_chart_race",
        output: "webpage",
        data: {
          title: "Revenue",
          timeAxis: "Year",
          durationSeconds: 1,
          frames: [{ timestamp: "2025", items: [{ label: "Prism", value: 100 }] }]
        }
      }
    });

    expect(result.isError).toBe(true);
  });

  it("reports the applied pacing in structuredContent", async () => {
    const result = await client.callTool({
      name: "render_graphic",
      arguments: {
        template: "bar_chart_race",
        output: "webpage",
        data: {
          title: "Revenue",
          timeAxis: "Year",
          durationSeconds: 5,
          frames: Array.from({ length: 240 }, (_, index) => ({
            timestamp: `frame-${index}`,
            items: [{ label: "Prism", value: index }]
          }))
        }
      }
    });

    // 5s over 239 transitions is far under the floor, so the request cannot survive.
    expect(result.structuredContent).toMatchObject({
      data: { durationSeconds: 5 },
      pacing: { requestedSeconds: 5, frameDurationMs: 300, playthroughMs: 71_700 }
    });
  });

  it("omits requestedSeconds when the caller left the tempo alone", async () => {
    const result = await client.callTool({
      name: "render_graphic",
      arguments: {
        template: "bar_chart_race",
        output: "webpage",
        data: {
          title: "Revenue",
          timeAxis: "Year",
          frames: [
            { timestamp: "2025", items: [{ label: "Prism", value: 100 }] },
            { timestamp: "2026", items: [{ label: "Prism", value: 140 }] }
          ]
        }
      }
    });

    const pacing = (result.structuredContent as { pacing: Record<string, unknown> }).pacing;

    expect(pacing).not.toHaveProperty("requestedSeconds");
    expect(pacing).toMatchObject({ frameDurationMs: 6000, playthroughMs: 6000 });
  });

  it("leads with a human-readable summary that explains a clamped request", async () => {
    const result = await client.callTool({
      name: "render_graphic",
      arguments: {
        template: "bar_chart_race",
        output: "webpage",
        data: {
          title: "Revenue",
          timeAxis: "Year",
          durationSeconds: 5,
          frames: Array.from({ length: 240 }, (_, index) => ({
            timestamp: `frame-${index}`,
            items: [{ label: "Prism", value: index }]
          }))
        }
      }
    });

    const content = result.content as Array<{ type: string; text: string }>;

    // Prose first, so a host that surfaces only the leading block shows something useful.
    expect(content[0]?.text).toContain("paced at 72s");
    expect(content[0]?.text).toContain("Send fewer frames");
    expect(() => JSON.parse(content[0]?.text ?? "")).toThrow();
    // The serialized payload must still be there for hosts without structuredContent.
    expect(JSON.parse(content[1]?.text ?? "")).toMatchObject({ type: "graphic_render" });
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
