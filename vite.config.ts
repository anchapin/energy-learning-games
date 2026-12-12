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
        "fast-or-right-prototype": resolve(__dirname, "prototype/fast-or-right/index.html"),
        "fast-or-right-sim": resolve(__dirname, "sim/fast-or-right/index.html"),
        "rated-performance-prototype": resolve(__dirname, "prototype/rated-performance/index.html"),
        "rated-performance-sim": resolve(__dirname, "sim/rated-performance/index.html"),
        "retrofit-plan-prototype": resolve(__dirname, "prototype/retrofit-plan/index.html"),
        "retrofit-plan-sim": resolve(__dirname, "sim/retrofit-plan/index.html"),
        "portfolio-standard-prototype": resolve(__dirname, "prototype/portfolio-standard/index.html"),
        "portfolio-standard-sim": resolve(__dirname, "sim/portfolio-standard/index.html"),
        "balance-point-prototype": resolve(__dirname, "prototype/balance-point/index.html"),
        "balance-point-sim": resolve(__dirname, "sim/balance-point/index.html"),
        "peak-shaver-prototype": resolve(__dirname, "prototype/peak-shaver/index.html"),
        "peak-shaver-sim": resolve(__dirname, "sim/peak-shaver/index.html"),
        "setback-showdown-prototype": resolve(__dirname, "prototype/setback-showdown/index.html"),
        "setback-showdown-sim": resolve(__dirname, "sim/setback-showdown/index.html"),
        "fault-finder-prototype": resolve(__dirname, "prototype/fault-finder/index.html"),
        "fault-finder-sim": resolve(__dirname, "sim/fault-finder/index.html"),
        "air-loop-builder-prototype": resolve(__dirname, "prototype/air-loop-builder/index.html"),
        "air-loop-builder-sim": resolve(__dirname, "sim/air-loop-builder/index.html"),
      },
    },
  },
});
