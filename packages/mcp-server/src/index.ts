#!/usr/bin/env node

import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";

import { createPrismMcpServer } from "./server.js";

const main = async (): Promise<void> => {
  const server = createPrismMcpServer();
  const transport = new StdioServerTransport();

  await server.connect(transport);
};

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.stack ?? error.message : String(error);

  console.error(`Prism MCP server failed: ${message}`);
  process.exitCode = 1;
});
