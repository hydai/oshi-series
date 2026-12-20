import vue from "@vitejs/plugin-vue";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [vue()],
  test: {
    include: ["test/client/**/*.test.ts"],
    environment: "jsdom",
    // Vitest turns every stylesheet into an empty module, one imported with `?raw` too. The tests that
    // read a stylesheet as text need its real text.
    css: { include: [/\.css\?raw$/] },
  },
});
