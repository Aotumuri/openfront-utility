// Vite build configuration; relative base so the build works on GitHub Pages sub-paths.
import { defineConfig } from "vitest/config";
import vue from "@vitejs/plugin-vue";
import { fileURLToPath, URL } from "node:url";

export default defineConfig({
  base: "./",
  plugins: [vue()],
  resolve: {
    alias: { "@": fileURLToPath(new URL("./Src", import.meta.url)) },
  },
  test: { include: ["Tests/**/*.test.ts"] },
});
