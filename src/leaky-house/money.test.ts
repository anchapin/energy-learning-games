// Money and carbon (#21, LH-22). Expected values hand-copied from an independent oracle of the spec's formulas.
import { describe, expect, it } from "vitest";
import data from "../../data/eia-2024-prices-emissions.json";
import { ALL_LEVELS, allDesigns, PRICES, evaluate, levelById, MONEY_NOTE, MONEY_SOURCES_URL, money, moneyLines, MORE_TERMS, parDesign, startDesign, type Design } from "./model";

const denver = levelById("denver");
const d = (wall: string, window: string, air: string) => ({ wall, window, air }) as Design;

describe("money and carbon (LH-22)", () => {
  it("uses the cited EIA data, equal to the data file, for every level's state", () => {
    const { gas_co2_lb_per_mmbtu, gas_co2_lb_per_mcf, states } = data;
    expect(PRICES).toEqual({ gas_co2_lb_per_mmbtu, gas_co2_lb_per_mcf, states });
    for (const level of ALL_LEVELS) expect(PRICES.states.some((s) => s.station === level.station), level.id).toBe(true);
  });

  it("Denver: existing house, par and the 20-year best", () => {
    expect(money(startDesign(denver), denver)).toEqual({ bill: 1458, co2: 7.6, cost: 0, saving: 0, payback: null, lifetime: 29160 });
    expect(money(d("r13", "double", "sealed"), denver)).toEqual({ bill: 749, co2: 3.9, cost: 11500, saving: 709, payback: 16.2, lifetime: 26480 });
    expect(money(d("r13", "double", "tight"), denver)).toEqual({ bill: 619, co2: 3.2, cost: 14000, saving: 839, payback: 16.7, lifetime: 26380 });
  });

  it("other levels: Atlanta: summer start, heat-pump par, Minneapolis par", () => {
    expect(money(startDesign(levelById("atlanta-summer")), levelById("atlanta-summer"))).toMatchObject({ bill: 1914, co2: 5.2 });
    const hp = levelById("denver-heat-pump");
    expect(money(parDesign(hp), hp)).toEqual({ bill: 2357, co2: 6.9, cost: 10500, saving: 4228, payback: 2.5, lifetime: 57640 });
    expect(money(startDesign(hp), hp)).toMatchObject({ bill: 6585, co2: 19.2 });
    expect(money(d("r21", "double", "tight"), levelById("minneapolis"))).toMatchObject({ bill: 681, co2: 3.5, payback: 14.5, lifetime: 30620 });
  });

  it("lines: start, par (a win) and an upgrade that saves nothing", () => {
    expect(moneyLines(startDesign(denver), denver)).toEqual([
      "Yearly energy bill: $1,458 (existing house $1,458).",
      "Yearly CO₂: 7.6 metric tons (existing house 7.6).",
      "No upgrades yet.",
      "20-year cost (upgrades plus 20 years of bills at 2024 prices): $29,160.",
    ]);
    expect(moneyLines(d("r13", "double", "sealed"), denver)).toEqual([
      "Yearly energy bill: $749 (existing house $1,458).",
      "Yearly CO₂: 3.9 metric tons (existing house 7.6).",
      "Upgrades: $11,500, saving $709 a year: simple payback 16.2 years.",
      "20-year cost (upgrades plus 20 years of bills at 2024 prices): $26,480.",
      "Cheapest winning design over 20 years: R-13 walls, double pane windows and tight, 0.25 ACH air sealing, $14,000 upfront and $26,380 over 20 years.",
    ]);
    const mpls = levelById("minneapolis");
    expect(moneyLines(parDesign(mpls), mpls).at(-1)).toBe("Par is also the cheapest winning design over 20 years.");
  });

  it("every upgraded design lowers the bill, so payback always exists", () => {
    for (const level of ALL_LEVELS) {
      for (const x of allDesigns(level).slice(1)) expect(money(x, level).saving, `${level.id} ${JSON.stringify(x)}`).toBeGreaterThan(0);
    }
  });

  it("the cheapest design over 20 years differs from par on some level, and never ties", () => {
    let differs = 0;
    for (const level of ALL_LEVELS) {
      const wins = allDesigns(level).filter((x) => evaluate(x, level).outcome === "win");
      const lives = wins.map((x) => money(x, level).lifetime);
      const best = Math.min(...lives);
      expect(lives.filter((v) => v === best), level.id).toHaveLength(1);
      if (JSON.stringify(wins[lives.indexOf(best)]) !== JSON.stringify(parDesign(level))) differs++;
    }
    expect(differs).toBe(6);
  });

  it("states its sources and assumptions, and explains simple payback", () => {
    expect(MONEY_NOTE).toBe(
      "Bills use 2024 state-average residential prices. CO₂ uses a combustion factor for gas and the state's 2024 power-plant rate for electricity. The gas furnace (80% efficient) and old AC efficiencies are illustrative; the 20-year cost holds prices at 2024 levels with no discounting.",
    );
    expect(MONEY_SOURCES_URL).toMatch(/specs\/leaky-house\.md#money-and-carbon-21$/);
    expect(MORE_TERMS.at(-1)).toBe("Simple payback: the years it takes for the yearly bill savings to repay the upgrade cost.");
  });
});
