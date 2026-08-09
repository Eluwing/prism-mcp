# MCPB Distribution

## Scope

The bar chart race demo can be packaged as a local MCP Bundle for one-click installation in Claude Desktop.

The development bundle is unsigned and intended for local testing. Signing, automatic updates, and public directory submission are outside this milestone.

## Build

From the repository root:

```bash
npm run pack:mcpb
```

The command:

1. builds `graphic-core`
2. builds the MCP App as a single HTML file
3. bundles the MCP server and runtime dependencies into one ESM file
4. assembles the MCPB staging directory
5. validates the manifest
6. creates the installable archive

Outputs:

```text
dist/mcpb/
  manifest.json
  package.json
  assets/bar-chart-race.html
  server/index.js

dist/prism-mcp-0.1.0.mcpb
```

## Individual Commands

```bash
npm run build:mcpb
npm run validate:mcpb
npm run pack:mcpb
```

`build:mcpb` only prepares `dist/mcpb`. `validate:mcpb` validates that directory with the official MCPB CLI. `pack:mcpb` runs both steps and creates the archive.

## Install In Claude Desktop

1. Open Claude Desktop settings.
2. Open `Extensions`.
3. Open `Advanced settings`.
4. Choose `Install Extension`.
5. Select `dist/prism-mcp-0.1.0.mcpb`.
6. Start a new conversation and ask Claude to render a bar chart race.

The development archive is unsigned, so Claude Desktop may show an unsigned-extension warning. Review the bundle and continue only in a trusted local environment.

After rebuilding the archive, reinstall it to test the updated version. Direct `claude_desktop_config.json` registration remains faster for repeated source-level development.

## Runtime Layout

The manifest starts the bundled server with Claude Desktop's Node runtime and provides the installed HTML path through `PRISM_MCP_APP_PATH`.

The server resolves the MCP App HTML in this order:

1. `PRISM_MCP_APP_PATH`
2. packaged `assets/bar-chart-race.html`
3. development workspace output

No local web server or external network connection is required for the inline preview.

## Deferred Work

- production signing
- icons and screenshots
- release automation
- update metadata
- public directory submission
- Windows installation verification
