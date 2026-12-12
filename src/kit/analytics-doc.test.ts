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
      const row = doc.split("\n").find((line) => line.startsWith(`| \`${event}\` |`));
      expect(row, `event ${event} has a row`).toBeDefined();
      // Each field (including shorthand like `r`) must be in that event's own row.
      const keys = body!.split(",").map((part) => part.split(":")[0]!.trim()).filter((k) => /^[a-zA-Z]+$/.test(k));
      expect(keys.length, `${event} has detail fields`).toBeGreaterThan(0);
      for (const key of keys) expect(row, `${event}.${key}`).toContain(`\`${key}\``);
    }
  });

  it("its example parses and has the recorder's shape", () => {
    const example = JSON.parse(doc.match(/```json\n([\s\S]*?)```/)![1]!);
    expect(Object.keys(example)).toEqual(["schema", "game", "events"]);
    for (const e of example.events) expect(Object.keys(e)).toEqual(["n", "t", "event", "detail"]);
  });
});
