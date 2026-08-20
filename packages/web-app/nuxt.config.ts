import { fileURLToPath } from "node:url";

const featuresDirectory = fileURLToPath(new URL("./features", import.meta.url));
const focusPanelStylesheet = fileURLToPath(
  new URL("./shared/styles/focus-panel.css", import.meta.url)
);

export default defineNuxtConfig({
  compatibilityDate: "2026-07-12",
  modules: ["@nuxtjs/tailwindcss"],
  // Same stylesheet the MCP Apps bundle imports, so both surfaces read one set
  // of Focus Panel tokens.
  css: [focusPanelStylesheet],
  tailwindcss: {
    config: {
      content: {
        files: [`${featuresDirectory}/**/*.{vue,js,ts}`]
      }
    }
  },
  typescript: {
    strict: true,
    typeCheck: true
  }
});
