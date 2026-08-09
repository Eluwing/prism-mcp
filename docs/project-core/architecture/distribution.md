# Distribution Strategy

## Goal

Define how Prism MCP can be shared with developers, teams, and eventually general Claude users.

There is no single universal MCP app store path for every use case. Distribution depends on whether the server is local, project-scoped, remote, or submitted to a directory/registry.

## Distribution Modes

### 1. Developer Sharing

Best for early development and open source users.

Publish:

- GitHub repository
- npm package
- Claude Desktop config snippet
- Example `.mcp.json`

Example Claude Desktop config:

```json
{
  "mcpServers": {
    "prism-mcp": {
      "command": "npx",
      "args": ["-y", "prism-mcp"]
    }
  }
}
```

Local development config:

```json
{
  "mcpServers": {
    "prism-mcp": {
      "command": "node",
      "args": [
        "/absolute/path/to/prism-mcp/packages/mcp-server/dist/index.js"
      ]
    }
  }
}
```

This is the simplest first distribution target.

### 2. Team or Project Sharing

For Claude Code and project-based workflows, provide a project-scoped `.mcp.json`.

Example:

```json
{
  "mcpServers": {
    "prism-mcp": {
      "command": "npx",
      "args": ["-y", "prism-mcp"]
    }
  }
}
```

This file can be checked into the repository so team members get the same MCP server configuration after review and approval.

For local development, project config may use environment variables or absolute paths, but public shared configs should avoid machine-specific paths.

### 3. Claude Desktop Bundle

MCPB is the preferred installable format for sharing the local stdio server with Claude Desktop users who should not edit JSON configuration manually.

The bar chart race demo currently provides an unsigned development bundle:

```bash
npm run pack:mcpb
```

```text
dist/prism-mcp-0.1.0.mcpb
```

The archive contains a bundled Node.js MCP server and the single-file MCP App HTML. It does not require a separate local preview server.

### 4. General User Sharing

For non-developer users, local stdio setup is too manual. A hosted remote MCP server is a better target.

Target shape:

```text
MCP endpoint:
  https://api.prism-mcp.example/mcp

Preview/render app:
  https://app.prism-mcp.example/renders/{renderId}
```

This requires:

- Remote MCP transport, preferably HTTP
- Hosted web preview app
- Hosted render storage
- Authentication
- Tenant/user data isolation
- Rate limits and abuse controls

### 5. Directory or Registry Submission

Potential channels:

- Anthropic Directory / Claude Connectors
- MCP Registry or community MCP directories
- Claude Code plugin marketplace
- npm
- GitHub

Directory submission is a later productization step. The project should first prove the local MCP Apps experience, then move to hosted remote MCP.

## Recommended Roadmap

```text
Phase 1:
  GitHub repo
  npm package
  Claude Desktop config snippet
  local stdio MCP server

Phase 2:
  Project-scoped .mcp.json
  Claude Code/team sharing
  Local MCPB installation
  documented install flow

Phase 3:
  Remote HTTP MCP server
  hosted Nuxt preview app
  hosted render storage
  auth and user isolation

Phase 4:
  Anthropic Directory / MCP Registry submission
  production docs
  security review
```

## Important Product Constraint

Localhost-based previews are fine for development but not enough for broad sharing.

During local development:

```text
http://localhost:3000/renders/{renderId}
```

For shared use:

```text
https://app.prism-mcp.example/renders/{renderId}
```

If MCP Apps inline UI is the main experience, the server should still provide fallback URLs and snapshots for clients that do not support inline UI.

## Packaging Notes

The npm package should expose a binary entrypoint for the MCP server.

Target install experience:

```json
{
  "mcpServers": {
    "prism-mcp": {
      "command": "npx",
      "args": ["-y", "prism-mcp", "--stdio"]
    }
  }
}
```

The server should support:

- `--stdio` for Claude Desktop/local MCP clients
- Future `--http` or server mode for hosted deployments

## Security Notes

Sharing an MCP server means users are trusting executable code or a remote service.

Before public distribution:

- Validate all inputs
- Avoid stdout logging in stdio mode
- Provide clear permission/tool descriptions
- Document what data is stored
- Add payload size limits
- Add auth for remote deployments
- Add rate limits
- Avoid storing sensitive data by default
