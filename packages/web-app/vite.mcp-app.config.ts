import vue from "@vitejs/plugin-vue";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";

const appDirectory = fileURLToPath(new URL("./mcp-app", import.meta.url));
const outputDirectory = fileURLToPath(new URL("./dist/mcp-app", import.meta.url));

export default defineConfig({
  root: appDirectory,
  plugins: [vue(), viteSingleFile()],
  build: {
    target: "es2022",
    outDir: outputDirectory,
    emptyOutDir: true
  }
});
