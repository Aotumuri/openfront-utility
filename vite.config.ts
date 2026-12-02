// Vite build configuration; relative base so the build works on GitHub Pages sub-paths.
import { defineConfig } from "vitest/config";
import vue from "@vitejs/plugin-vue";
import { VitePWA } from "vite-plugin-pwa";
import { fileURLToPath, URL } from "node:url";
import { execSync } from "node:child_process";

/** Short git commit of the build, or "unknown" outside a git checkout. */
function readCommit(): string {
  try {
    return (
      execSync("git rev-parse --short HEAD", { stdio: ["ignore", "pipe", "ignore"] })
        .toString()
        .trim() || "unknown"
    );
  } catch {
    return "unknown";
  }
}

export default defineConfig({
  base: "./",
  define: { __BUILD_COMMIT__: JSON.stringify(readCommit()), __BUILD_TIME__: JSON.stringify(new Date().toISOString()) },
  plugins: [
    vue(),
    VitePWA({
      registerType: "prompt",
      manifest: {
        name: "OpenFront Pattern Editor",
        short_name: "OF Patterns",
        start_url: "./",
        scope: "./",
        display: "standalone",
        background_color: "#181a20",
        theme_color: "#181a20",
        icons: [
          { src: "Icon192.png", sizes: "192x192", type: "image/png" },
          { src: "Icon512.png", sizes: "512x512", type: "image/png", purpose: "any maskable" },
        ],
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,bin,json,png,svg}"],
        navigateFallback: "index.html",
        cleanupOutdatedCaches: true,
        runtimeCaching: [
          // The entry document is fetched from the network first so online visits always see the newest build.
          { urlPattern: ({ request }) => request.mode === "navigate", handler: "NetworkFirst", options: { cacheName: "pages", networkTimeoutSeconds: 3 } },
        ],
      },
    }),
  ],
  resolve: {
    alias: { "@": fileURLToPath(new URL("./Src", import.meta.url)) },
  },
  test: { include: ["Tests/**/*.test.ts"] },
});
