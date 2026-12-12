// #15: the teacher pack stays true to the spec and the model.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { changeText, DEFAULT_DESIGN, evaluate, fewestUpgradesToWin, heatLoss, levelById, parCost } from "./leaky-house/model";

const read = (p: string) => readFileSync(resolve(import.meta.dirname, "..", p), "utf8");
const pack = read("teacher/leaky-house.md");
const spec = read("specs/leaky-house.md");

describe("teacher pack (#15)", () => {
  it("every learning goal cites criteria that exist in the spec", () => {
    const goals = [...pack.matchAll(/^- \*\*(G\d) [^*]+\*\*.*\(([^)]+)\)$/gm)];
    expect(goals.map((g) => g[1])).toEqual(["G1", "G2", "G3", "G4", "G5"]);
    for (const [, id, refs] of goals) {
      const ids = refs!.split(",").map((s) => s.trim());
      expect(ids.length, id).toBeGreaterThan(0);
      for (const ref of ids) expect(spec, `${id} cites ${ref}`).toContain(`**${ref} `);
    }
  });

  it("the answer key matches the model", () => {
    const key = Object.fromEntries([...pack.matchAll(/^\| (W\d) \| (.+) \|$/gm)].map((m) => [m[1], m[2]]));
    const denver = levelById("denver");
    const start = heatLoss(DEFAULT_DESIGN, denver.hdd);
    const total = (id: string) => evaluate(DEFAULT_DESIGN, levelById(id)).loss.total.toFixed(1);
    expect(key).toEqual({
      W1: `${start.total.toFixed(1)} MMBtu/yr`,
      W2: `Windows, ${start.windows.toFixed(1)} MMBtu/yr`,
      W3: changeText(DEFAULT_DESIGN, { ...DEFAULT_DESIGN, wall: "r13" }, denver).match(/(\$[\d,]+ per MMBtu\/yr saved)/)![1],
      W4: `$${parCost(denver).toLocaleString("en-US")}`,
      W5: String(fewestUpgradesToWin(levelById("minneapolis"))),
      W6: `${total("fairbanks")} MMBtu/yr (Atlanta: ${total("atlanta")} MMBtu/yr)`,
    });
    expect(levelById("fairbanks").hdd / levelById("atlanta").hdd).toBeCloseTo(5.3, 1);
  });

  it("the embed snippet is responsive", () => {
    expect(pack).toMatch(/<iframe [^>]*style="width: 100%; max-width: 820px;/);
    expect(pack).not.toMatch(/<iframe [^>]*\swidth="/);
  });

  it("the embed snippet and the offline link point at the deployed builds", () => {
    expect(pack).toContain('<iframe src="https://anchapin.github.io/energy-learning-games/sim/leaky-house/" title="Leaky House"');
    expect(pack).toContain("https://anchapin.github.io/energy-learning-games/leaky-house-offline.html");
  });
});
