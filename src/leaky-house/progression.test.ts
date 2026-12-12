// Progression levels (#20, LH-21). Expected values are hand-copied from an independent oracle of the spec's formulas.
import { describe, expect, it } from "vitest";
import data from "../../data/noaa-normals-1991-2020.json";
import {
  ALL_LEVELS, allDesigns, heatLoss, arrowFractions, breakdownLines, changeText, costOf, debriefText, evaluate, fewestUpgradesToWin, FOUNDATIONS,
  houseViewLabel, LEVELS, levelById, nextStepSavings, nextStepText, parDesign, pathsOf, PROGRESSION, ROOFS, startDesign, stars, type Design,
  barValues, DISCLAIMER, disclaimerFor, GLOSSARY, introLines, MORE_TERMS, NEXT_STEP_QUESTION, nextStepQuestion, outcomeText, starsText, SYSTEMS,
} from "./model";

const attic = levelById("minneapolis-attic");
const basement = levelById("denver-basement");

describe("progression levels (LH-21)", () => {
  it("come after the original five, which are unchanged", () => {
    expect(ALL_LEVELS.map((l) => l.id)).toEqual([
      ...LEVELS.map((l) => l.id), "minneapolis-attic", "denver-basement", "atlanta-summer", "denver-heat-pump",
    ]);
    expect(PROGRESSION.map((l) => [l.label, l.name, l.budget, l.target])).toEqual([
      ["Minneapolis: attic", "Minneapolis", 21000, 67],
      ["Denver: basement", "Denver", 9500, 102],
      ["Atlanta: summer", "Atlanta", 14500, 55],
      ["Denver: heat pump", "Denver", 13500, 54],
    ]);
    expect(pathsOf(attic)).toEqual(["walls", "windows", "air", "roof"]);
    expect(pathsOf(basement)).toEqual(["walls", "windows", "air", "roof", "foundation"]);
    expect(pathsOf(levelById("denver"))).toEqual(["walls", "windows", "air"]);
  });

  it("use the cited climate normal of their city's station", () => {
    for (const l of PROGRESSION) {
      const s = data.stations.find((x) => x.station === l.station)!;
      expect(l.hdd).toBe(s.hdd65);
      if ("cdd" in l) expect(l.cdd).toBe(s.cdd65);
    }
  });

  it("have the spec's roof and foundation options", () => {
    expect(ROOFS.map((o) => [o.label, o.u, o.cost])).toEqual([["R-11 (existing)", 0.08, 0], ["R-30", 0.032, 2500], ["R-49", 0.02, 4500]]);
    expect(FOUNDATIONS.map((o) => [o.label, o.u, o.cost])).toEqual([["Uninsulated (existing)", 0.15, 0], ["R-10", 0.06, 3000], ["R-20", 0.035, 6000]]);
  });

  it("start from the existing house on every path", () => {
    expect(startDesign(attic)).toEqual({ wall: "r7", window: "single", air: "leaky", roof: "r11" });
    expect(startDesign(basement)).toEqual({ wall: "r7", window: "single", air: "leaky", roof: "r11", foundation: "none" });
    expect(startDesign(levelById("denver"))).toEqual({ wall: "r7", window: "single", air: "leaky" });
  });

  it("loss and cost follow the design's paths, and a level counts only its own", () => {
    const d: Design = { wall: "r7", window: "single", air: "leaky", roof: "r30", foundation: "r10" };
    expect(heatLoss(d, basement.hdd).total).toBe(evaluate(d, basement).loss.total);
    expect(costOf(d)).toBe(5500);
    expect(evaluate(d, levelById("denver")).cost).toBe(0);
    expect(evaluate(d, attic).cost).toBe(2500);
  });

  it("enumerate every combination of their paths once", () => {
    expect(new Set(allDesigns(attic).map((d) => JSON.stringify(d))).size).toBe(81);
    expect(new Set(allDesigns(basement).map((d) => JSON.stringify(d))).size).toBe(243);
  });
});

describe("progression scenarios", () => {
  it("P1: existing house in Minneapolis: attic", () => {
    const r = evaluate(startDesign(attic), attic);
    expect(r.outcome).toBe("too-leaky");
    expect(r.loss).toEqual({ walls: 39.8, windows: 53.3, air: 51.1, roof: 14.2, total: 158.4 });
    expect(breakdownLines(r.loss)).toEqual([
      "Walls: 39.8 MMBtu/yr", "Windows: 53.3 MMBtu/yr", "Air leaks: 51.1 MMBtu/yr", "Roof: 14.2 MMBtu/yr", "Total: 158.4 MMBtu/yr",
    ]);
    expect(houseViewLabel(r.loss)).toBe("House view: heat-loss arrows. Walls 39.8, windows 53.3, air leaks 51.1, roof 14.2 MMBtu/yr.");
  });

  it("P2: par in Minneapolis: attic", () => {
    const d: Design = { wall: "r13", window: "double", air: "tight", roof: "r30" };
    const r = evaluate(d, attic);
    expect([r.outcome, r.cost, r.loss.total, stars(r, attic)]).toEqual(["win", 16500, 67, 3]);
    expect(parDesign(attic)).toEqual(d);
    expect(debriefText(d, attic)).toBe(
      "Debrief: the existing house in Minneapolis loses the most heat through windows (53.3 of 158.4 MMBtu/yr). " +
        "Your biggest remaining heat loss is windows (26.6 MMBtu/yr). " +
        "The cheapest winning design here is R-13 walls, double pane windows, tight, 0.25 ACH air sealing and R-30 roof, for $16,500. You found it.",
    );
  });

  it("P3: existing house in Denver: basement", () => {
    const r = evaluate(startDesign(basement), basement);
    expect(r.outcome).toBe("too-leaky");
    expect(r.loss).toEqual({ walls: 31.5, windows: 42.2, air: 40.5, roof: 11.3, foundation: 16.9, total: 142.4 });
  });

  it("P4: par in Denver: basement", () => {
    const d: Design = { wall: "r7", window: "single", air: "tight", roof: "r11", foundation: "r10" };
    const r = evaluate(d, basement);
    expect([r.outcome, r.cost, r.loss.total, stars(r, basement)]).toEqual(["win", 7000, 101.9, 3]);
    expect(parDesign(basement)).toEqual(d);
    expect(fewestUpgradesToWin(basement)).toBe(2);
    expect(fewestUpgradesToWin(attic)).toBe(3);
  });

  it("change line, next-step answer and grammar for the new paths", () => {
    const start = startDesign(attic);
    expect(changeText(start, { ...start, roof: "r30" }, attic)).toBe("R-30 roof: $2,500 more, saves 8.5 MMBtu/yr: $294 per MMBtu/yr saved.");
    expect(nextStepSavings(startDesign(basement), basement)).toEqual({ walls: 14.2, windows: 21.1, air: 20.2, roof: 6.8, foundation: 10.1 });
    expect(nextStepText(startDesign(basement), basement, "foundation")).toBe(
      "Not quite: one step up on windows saves the most: 21.1 MMBtu/yr (walls 14.2, air leaks 20.2, the roof 6.8, the foundation 10.1).",
    );
    const best = { wall: "r21", window: "single", air: "leaky", roof: "r49", foundation: "r20" } as Design;
    expect(nextStepText(best, basement, "roof")).toMatch(/^Not quite: the roof is already at its best option\. /);
    expect(nextStepText(best, basement, "walls")).toMatch(/^Not quite: walls are already at their best option\. /);
  });

  it("house-view arrows cover the level's paths only", () => {
    expect(Object.keys(arrowFractions(evaluate(startDesign(basement), basement).loss, basement))).toEqual(["walls", "windows", "air", "roof", "foundation"]);
    expect(Object.keys(arrowFractions(evaluate(startDesign(attic), attic).loss, attic))).toEqual(["walls", "windows", "air", "roof"]);
  });
});

describe("progression level design (LH-5, LH-10, LH-13, LH-15 and the spec's extra rules)", () => {
  it.each(PROGRESSION.map((l) => [l.label!, l] as const))("%s", (_n, level) => {
    const designs = allDesigns(level);
    const start = startDesign(level);
    const wins = designs.filter((d) => evaluate(d, level).outcome === "win");
    expect(evaluate(start, level).outcome).not.toBe("win");
    expect(designs.some((d) => evaluate(d, level).outcome === "too-leaky")).toBe(true);
    const par = Math.min(...wins.map(costOf));
    expect(wins.filter((d) => costOf(d) === par)).toHaveLength(1);
    expect(new Set(wins.map((d) => stars(evaluate(d, level), level)))).toEqual(new Set([1, 2, 3]));
    expect([1, 2, 3]).toContain(fewestUpgradesToWin(level));
    // Par uses what the level adds: the system on the heat-pump level, else its last new path (the cooling level adds none).
    const key = "system" in level ? "system" : (({ roof: "roof", foundation: "foundation" } as const)[pathsOf(level).at(-1) as "roof"] ?? null);
    if (key && !("cdd" in level && !("system" in level))) expect(parDesign(level)[key]).not.toBe(start[key]);
    for (const d of designs) {
      const v = Object.values(nextStepSavings(d, level));
      if (v.length) expect(v.filter((s) => s === Math.max(...v)), JSON.stringify(d)).toHaveLength(1);
    }
    for (const d of [start, ...wins]) {
      const loss = evaluate(d, level).loss as Record<string, number>;
      const v = pathsOf(level).map((p) => loss[p]!);
      expect(v.filter((x) => x === Math.max(...v)), JSON.stringify(d)).toHaveLength(1);
      const [shown, total] = [breakdownLines(evaluate(d, level).loss).slice(0, -1), loss.total!];
      expect(Math.round(shown.reduce((s, l) => s + Number(l.match(/[\d.]+/)![0]), 0) * 10)).toBe(Math.round(total * 10));
    }
  });
});

const summer = levelById("atlanta-summer");
const heatPump = levelById("denver-heat-pump");

describe("cooling and the heat pump (spec: Cooling and the heat pump)", () => {
  it("has the spec's systems", () => {
    expect(SYSTEMS.map((s) => [s.label, s.copHeat, s.copCool, s.cost])).toEqual([
      ["Electric furnace and old AC (existing)", 1, 2.5, 0],
      ["Heat pump", 2.5, 3.5, 9000],
      ["High-efficiency heat pump", 3.5, 4.5, 14000],
    ]);
    expect(startDesign(heatPump)).toEqual({ wall: "r7", window: "single", air: "leaky", roof: "r11", foundation: "none", system: "furnace" });
    expect(allDesigns(heatPump)).toHaveLength(729);
    expect(pathsOf(summer)).toEqual(["walls", "windows", "air", "roof"]);
  });

  it("P5: the existing house in Atlanta: summer", () => {
    const r = evaluate(startDesign(summer), summer);
    expect(r.loss).toEqual({ walls: 24.6, windows: 33, air: 31.7, roof: 8.8, total: 98.1, heating: 54.2, cooling: 43.9 });
    expect(outcomeText(r, summer)).toBe(
      "Still too leaky. Heating and cooling load 98.1 MMBtu/yr (heating 54.2, cooling 43.9; target 55). Cost $0 of $14,500 budget.",
    );
    expect(breakdownLines(r.loss)).toEqual([
      "Walls: 24.6 MMBtu/yr", "Windows: 33.0 MMBtu/yr", "Air leaks: 31.7 MMBtu/yr", "Roof: 8.8 MMBtu/yr", "Total: 98.1 MMBtu/yr",
    ]);
    expect(houseViewLabel(r.loss, summer)).toBe(
      "House view: heat-flow arrows (heating and cooling). Walls 24.6, windows 33.0, air leaks 31.7, roof 8.8 MMBtu/yr.",
    );
  });

  it("P6: par in Atlanta: summer", () => {
    const d: Design = { wall: "r13", window: "double", air: "sealed", roof: "r11" };
    const r = evaluate(d, summer);
    expect([r.outcome, r.loss.total, r.cost, stars(r, summer)]).toEqual(["win", 54.7, 11500, 3]);
    expect(parDesign(summer)).toEqual(d);
    expect(fewestUpgradesToWin(summer)).toBe(3);
    expect(debriefText(d, summer)).toBe(
      "Debrief: the existing house in Atlanta moves the most heat (heating and cooling) through windows (33.0 of 98.1 MMBtu/yr). " +
        "Your biggest remaining heat flow is windows (16.5 MMBtu/yr). " +
        "The cheapest winning design here is R-13 walls, double pane windows, sealed, 0.5 ACH air sealing and R-11 (existing) roof, for $11,500. You found it.",
    );
    expect(nextStepSavings(startDesign(summer), summer)).toEqual({ walls: 11, windows: 16.5, air: 15.9, roof: 5.3 });
  });

  it("P7: the existing house in Denver: heat pump", () => {
    const r = evaluate(startDesign(heatPump), heatPump);
    expect([r.outcome, r.energy, r.loss.heating, r.loss.cooling, r.loss.total]).toEqual(["too-leaky", 150.6, 142.4, 20.6, 163]);
    expect(outcomeText(r, heatPump)).toBe(
      "Still uses too much energy. Electricity use 150.6 MMBtu/yr (target 54); load: heating 142.4, cooling 20.6 MMBtu/yr. Cost $0 of $13,500 budget.",
    );
  });

  it("P8: par in Denver: heat pump, and the system's change line", () => {
    const d: Design = { wall: "r7", window: "single", air: "sealed", roof: "r11", foundation: "none", system: "hp" };
    const r = evaluate(d, heatPump);
    expect([r.outcome, r.energy, r.cost, stars(r, heatPump)]).toEqual(["win", 53.9, 10500, 3]);
    expect(starsText(r, heatPump)).toBe("3 of 3 stars: you matched par.");
    expect(parDesign(heatPump)).toEqual(d);
    expect(fewestUpgradesToWin(heatPump)).toBe(2);
    const start = startDesign(heatPump);
    expect(changeText(start, { ...start, system: "hp" }, heatPump)).toBe(
      "Heat pump: $9,000 more, saves 87.7 MMBtu/yr: $103 per MMBtu/yr saved.",
    );
    expect(debriefText(d, heatPump)).toBe(
      "Debrief: the existing house in Denver moves the most heat (heating and cooling) through windows (48.3 of 163.0 MMBtu/yr). " +
        "Your biggest remaining heat flow is windows (48.3 MMBtu/yr). " +
        "The cheapest winning design here is R-7 (existing) walls, single pane (existing) windows, sealed, 0.5 ACH air sealing, " +
        "R-11 (existing) roof, uninsulated (existing) foundation and heat pump, for $10,500. You found it.",
    );
  });

  it("the heat-pump bar shows electricity split by load, summing to the electricity use", () => {
    const r = evaluate(startDesign(heatPump), heatPump);
    const v = barValues(r, heatPump);
    expect(Object.keys(v)).toEqual(["walls", "windows", "air", "roof", "foundation"]);
    expect(Object.values(v).reduce((a, b) => a + b, 0)).toBeCloseTo(150.6, 9);
    const loads = { walls: 36.1, windows: 48.3, air: 46.4, roof: 12.9, foundation: 19.3 };
    for (const [k, load] of Object.entries(loads)) expect(v[k as keyof typeof loads], k).toBeCloseTo((load * 150.6) / 163, 9);
    expect(barValues(evaluate(startDesign(summer), summer), summer)).toEqual({ walls: 24.6, windows: 33, air: 31.7, roof: 8.8 });
  });

  it("intro and next-upgrade question name each level's own quantity and paths", () => {
    expect(introLines(levelById("denver"))).toEqual([
      "Bring the house's yearly heating load under the target without going over budget.",
      "Heat escapes through walls, windows and air leaks: look at where it goes before you spend.",
    ]);
    expect(introLines(basement)[1]).toBe("Heat escapes through walls, windows, air leaks, the roof and the foundation: look at where it goes before you spend.");
    expect(introLines(summer)).toEqual([
      "Bring the house's yearly heating and cooling load under the target without going over budget.",
      "Heat moves in and out through walls, windows, air leaks and the roof: look at where it goes before you spend.",
    ]);
    expect(introLines(heatPump)[0]).toBe("Bring the house's yearly electricity use under the target without going over budget.");
    expect(nextStepQuestion(levelById("denver"))).toBe(NEXT_STEP_QUESTION);
    expect(nextStepQuestion(basement)).toBe(NEXT_STEP_QUESTION);
    expect(nextStepQuestion(summer)).toBe("Predict before your next upgrade: one step up on which path shrinks its heating and cooling load most?");
  });

  it("states the cooling simplification and adds the new terms", () => {
    expect(disclaimerFor(levelById("denver"))).toBe(DISCLAIMER);
    expect(disclaimerFor(summer)).toBe(
      "Simplified model: heating and cooling through the walls, windows, roof, foundation and air leaks only, with no sun or internal gains, which cause most of a real house's cooling load. Heating and cooling degree-days are real 1991–2020 climate normals (sources in the project's spec); insulation values, air leakage, system efficiencies and costs are illustrative, not measured data.",
    );
    expect(disclaimerFor(heatPump)).toBe(disclaimerFor(summer));
    expect(MORE_TERMS).toEqual([
      "Cooling degree-days: how much warmer than 65 °F it is, and for how long, over a year.",
      "COP: coefficient of performance, the heat a system moves per unit of electricity it uses; higher is better.",
      "Simple payback: the years it takes for the yearly bill savings to repay the upgrade cost.",
    ]);
    expect(GLOSSARY).toHaveLength(5);
  });
});
