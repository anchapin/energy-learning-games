import { resolve } from "node:path";
import { defineConfig } from "vite";

export default defineConfig({
  base: "./",
  build: {
    rollupOptions: {
      input: {
        index: resolve(__dirname, "index.html"),
        prototype: resolve(__dirname, "prototype/leaky-house/index.html"),
        sim: resolve(__dirname, "sim/leaky-house/index.html"),
      },
    },
  },
});
