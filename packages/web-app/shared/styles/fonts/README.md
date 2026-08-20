# Self-hosted fonts

`montserrat-latin-variable.woff2` is the Google Fonts `latin` subset of Montserrat
(variable, `wght` 100–900), downloaded from `fonts.gstatic.com`. It is self-hosted so
the MCP Apps iframe never needs a network request for type: the mcp-app build inlines
every asset as a `data:` URI, so this file ends up embedded in the single-file bundle.

Only the `latin` subset is vendored. CJK faces (Noto Sans JP / KR) are several MB even
subset, which cannot be inlined into the bundle, so Japanese and Korean text falls back
to the platform CJK stack declared in `--focus-panel-font-body`.

License: SIL Open Font License 1.1.
