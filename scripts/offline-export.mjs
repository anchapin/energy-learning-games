// Builds the SceneryStack Leaky House as one self-contained HTML file for offline use (#15):
// a single-input Vite build (one JS chunk), then the chunk is inlined into the page.
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { build } from "vite";

const root = resolve(import.meta.dirname, "..");
const out = mkdtempSync(join(tmpdir(), "leaky-offline-"));
try {
  await build({
    root,
    configFile: false,
    base: "./",
    logLevel: "warn",
    define: { "import.meta.env.VITE_ANALYTICS": JSON.stringify("off") }, // the offline copy ships without the record (#15, #18)
    build: {
      outDir: out,
      emptyOutDir: true,
      modulePreload: false,
      rollupOptions: { input: resolve(root, "sim/leaky-house/index.html"), output: { inlineDynamicImports: true } },
    },
  });
  const assets = join(out, "assets");
  const js = readdirSync(assets).filter((f) => f.endsWith(".js"));
  if (js.length !== 1 || readdirSync(assets).length !== 1) throw new Error(`expected one JS asset, got ${readdirSync(assets)}`);
  const code = readFileSync(join(assets, js[0]), "utf8").replaceAll("</script", "<\\/script");
  const html = readFileSync(join(out, "sim/leaky-house/index.html"), "utf8");
  const tag = /<script type="module" crossorigin src="[^"]+"><\/script>/;
  if (!tag.test(html)) throw new Error("module script tag not found");
  const single = html.replace(tag, () => `<script type="module">${code}</script>`);
  writeFileSync(resolve(root, "dist/leaky-house-offline.html"), single);
  console.log(`dist/leaky-house-offline.html: ${(single.length / 1024).toFixed(0)} kB`);
} finally {
  rmSync(out, { recursive: true, force: true });
}
