// #31: every player-facing string comes from one place per game (src/<game>/strings.ts, shared controls in src/kit/strings.ts).
// This fails on text literals anywhere else in the model, the builds and the prototype pages, so a new string can't bypass the tables.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const GAMES = ["leaky-house", "fast-or-right", "rated-performance", "retrofit-plan", "portfolio-standard", "balance-point", "peak-shaver", "setback-showdown", "fault-finder", "air-loop-builder"];
const CODE = [...GAMES.flatMap((g) => ["model", "sim", "prototype"].map((f) => `src/${g}/${f}.ts`)), "src/kit/sim.ts", "src/kit/dom.ts", "src/kit/analytics.ts"];
const PAGES = GAMES.flatMap((g) => [`prototype/${g}/index.html`, `sim/${g}/index.html`]);

// Literals that are code, not text: fonts, media queries, selectors, paths, file names, colours, error messages.
const TECHNICAL = /\d+px|system-ui|prefers-|input\[|^#[0-9a-f]{3,8}$|\.(json|ts)$|^\.{1,2}\/|^scenerystack/;
// shortcut: a lone lower-case word (e.g. `${n} upgrade${s}`) passes, since ids and class names look the same; review new templates by eye.
const looksLikeText = (s: string) => !TECHNICAL.test(s) && (/\p{L}{2,}[,.:;!?]? \p{L}{2,}/u.test(s) || /(^|[^-\w])\p{Lu}\p{Ll}{2,}/u.test(s) || /(?=\p{L})[^\x00-\x7F]/u.test(s));

export function textLiterals(source: string): string[] {
  const code = source
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/(^|[^:"'`])\/\/.*$/gm, "$1")
    .replace(/new (Range)?Error\([^;]*\);?/g, "");
  const literals = [...code.matchAll(/"((?:[^"\\\n]|\\.)*)"|'((?:[^'\\\n]|\\.)*)'|`((?:[^`\\]|\\.)*)`/g)].map((m) => m[1] ?? m[2] ?? m[3] ?? "");
  // In a template literal, only the text outside ${...} counts.
  return literals.map((s) => s.replace(/\$\{[^}]*\}/g, " ")).filter(looksLikeText);
}

export function pageText(html: string): string[] {
  const body = html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<!--[\s\S]*?-->/g, "");
  const nodes = [...body.matchAll(/>([^<]+)</g)].map((m) => m[1]!.trim()).filter(Boolean);
  const attrs = [...body.matchAll(/\b(?:aria-label|title|alt|placeholder|value)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g)].map((m) => m[1] ?? m[2] ?? m[3] ?? "").filter(Boolean);
  return [...nodes, ...attrs];
}

describe("player-facing strings live in the string tables (#31)", () => {
  it.each(CODE)("%s has no text literals", (file) => expect(textLiterals(readFileSync(file, "utf8"))).toEqual([]));
  it.each(PAGES)("%s has no text in the markup", (file) => expect(pageText(readFileSync(file, "utf8"))).toEqual([]));

  it("catches the kinds of text it guards against", () => {
    expect(textLiterals(`const a = "Sound"; const b = \`Score: \${n} of \${max}\`; const c = 'Next question';`)).toEqual(["Sound", "Score:   of  ", "Next question"]);
    expect(textLiterals(`const f = "bold 16px system-ui, sans-serif"; throw new Error(\`Unknown level: \${id}\`); // Some comment`)).toEqual([]);
    expect(pageText(`<h1>Leaky House</h1><p id="x"></p><title>T</title><button aria-label="Go">`)).toEqual(["Leaky House", "T", "Go"]);
    expect(pageText(`<input value='Start'><img alt=House>`)).toEqual(["Start", "House"]);
    expect(textLiterals(`const a = "Énergie"; const b = "能源"; const c = "run tests"; const d = "12px";`)).toEqual(["Énergie", "能源", "run tests"]);
  });
});
