import { fileURLToPath } from "node:url";

const featuresDirectory = fileURLToPath(new URL("./features", import.meta.url));

export default defineNuxtConfig({
  compatibilityDate: "2026-07-12",
  modules: ["@nuxtjs/tailwindcss"],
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
