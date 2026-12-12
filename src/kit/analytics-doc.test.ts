// docs/analytics.md must describe every event the games record (#18: "what is recorded is documented").
import { readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";

const root = resolve(import.meta.dirname, "../..");
const doc = readFileSync(join(root, "docs/analytics.md"), "utf8");
const sources = ["src/leaky-house", "src/fast-or-right"].flatMap((d) =>
  readdirSync(join(root, d)).filter((f) => f.endsWith(".ts") && !f.endsWith(".test.ts")).map((f) => readFileSync(join(root, d, f), "utf8")),
);

describe("analytics documentation (#18)", () => {
  it("documents every recorded event and every detail field", () => {
    const calls = sources.flatMap((s) => [...s.matchAll(/\.record\("([a-z-]+)",\s*\{([^}]*)\}/g)]);
    expect(calls.length).toBeGreaterThanOrEqual(5);
    for (const [, event, body] of calls) {
      expect(doc, `event ${event}`).toContain(`| \`${event}\` |`);
      const keys = [...body!.matchAll(/(?:^|,)\s*([a-zA-Z]+)\s*:/g)].map((m) => m[1]!);
      expect(keys.length, `${event} has detail fields`).toBeGreaterThan(0);
      for (const key of keys) expect(doc, `${event}.${key}`).toContain(`\`${key}\``);
    }
  });

  it("its example parses and has the recorder's shape", () => {
    const example = JSON.parse(doc.match(/```json\n([\s\S]*?)```/)![1]!);
    expect(Object.keys(example)).toEqual(["schema", "game", "events"]);
    for (const e of example.events) expect(Object.keys(e)).toEqual(["n", "t", "event", "detail"]);
  });
});
