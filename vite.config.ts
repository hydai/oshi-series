import vue from "@vitejs/plugin-vue";
import { defineConfig } from "vite";

// The Worker (`npm run dev:worker`, port 8787) answers /api/* during development.
export default defineConfig({
  plugins: [vue()],
  build: {
    outDir: "dist",
    emptyOutDir: true,
    // Font files stay separate so unicode-range can skip the ones a page does not use.
    assetsInlineLimit: (file) => (/\.woff2?$/.test(file) ? false : undefined),
  },
  server: { proxy: { "/api": "http://localhost:8787" } },
});
