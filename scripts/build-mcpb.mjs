import { chmod, copyFile, mkdir, rm, stat, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

import { build } from "esbuild";

const projectRoot = fileURLToPath(new URL("..", import.meta.url));
const stagingDirectory = fileURLToPath(new URL("../dist/mcpb/", import.meta.url));
const serverDirectory = fileURLToPath(new URL("../dist/mcpb/server/", import.meta.url));
const assetsDirectory = fileURLToPath(new URL("../dist/mcpb/assets/", import.meta.url));
const serverEntry = fileURLToPath(
  new URL("../packages/mcp-server/src/index.ts", import.meta.url)
);
const serverOutput = fileURLToPath(new URL("../dist/mcpb/server/index.js", import.meta.url));
const appBundle = fileURLToPath(
  new URL("../packages/web-app/dist/mcp-app/index.html", import.meta.url)
);
const appOutput = fileURLToPath(
  new URL("../dist/mcpb/assets/bar-chart-race.html", import.meta.url)
);
const manifestSource = fileURLToPath(new URL("../mcpb/manifest.json", import.meta.url));
const manifestOutput = fileURLToPath(new URL("../dist/mcpb/manifest.json", import.meta.url));
const packageOutput = fileURLToPath(new URL("../dist/mcpb/package.json", import.meta.url));

await rm(stagingDirectory, { recursive: true, force: true });
await Promise.all([
  mkdir(serverDirectory, { recursive: true }),
  mkdir(assetsDirectory, { recursive: true })
]);

await build({
  entryPoints: [serverEntry],
  outfile: serverOutput,
  absWorkingDir: projectRoot,
  bundle: true,
  format: "esm",
  platform: "node",
  target: "node20",
  sourcemap: false,
  legalComments: "none"
});

await Promise.all([
  copyFile(appBundle, appOutput),
  copyFile(manifestSource, manifestOutput),
  writeFile(
    packageOutput,
    `${JSON.stringify({ name: "prism-mcp-bundle", private: true, type: "module" }, null, 2)}\n`,
    "utf8"
  ),
  chmod(serverOutput, 0o755)
]);

const [serverStats, appStats] = await Promise.all([stat(serverOutput), stat(appOutput)]);

console.log(
  `Prepared MCPB staging directory at ${stagingDirectory} (${serverStats.size} byte server, ${appStats.size} byte app).`
);
