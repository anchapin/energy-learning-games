// Portfolio Standard (#24). Expected values hand-copied from an independent Python oracle of specs/portfolio-standard.md.
import { describe, expect, it } from "vitest";
import data from "../../data/eia-2024-prices-emissions.json";
import {
  allPlans, bestPlan, billOf, buildingLines, BUILDINGS, buy, canBuy, COMMERCIAL, finishPeriod, fineOf, isDone, nextStep, periodLines, resultLines, restartPeriod, START,
  statusText, tenYearCost, type Level, type PortfolioState,
} from "./model";

const [ATL, SEA, DEN, MSP, FAI] = [0, 1, 2, 3, 4];
const play = (periods: number[][]): PortfolioState =>
  periods.reduce((s, buys) => finishPeriod(buys.reduce((t, i) => {
    const next = buy(t, i);
    if (next === t) throw new Error(`could not buy for building ${i} in period ${t.period}`);
    return next;
  }, s)), START);
const ALL = [ATL, SEA, DEN, MSP, FAI];
const P1 = [[...ALL, FAI], [ATL], [MSP]];
const LESSON =
  "Tune up every building first. Then go deep first where waiting would stop the retrofit paying for itself before year 10; one that still pays later can wait, and where it never pays, the fine is cheaper.";

describe("Portfolio Standard", () => {
  it("prices equal the data file's commercial block", () => {
    expect(COMMERCIAL).toEqual(data.commercial);
  });

  it("bills and fines per building match the oracle", () => {
    expect(BUILDINGS.map((b) => [0, 1, 2].map((l) => billOf(b, l as Level)))).toEqual([
      [109151, 92778, 65490], [47146, 40074, 28288], [140841, 119715, 84505], [55227, 46943, 33136], [94609, 80417, 56765],
    ]);
    expect(BUILDINGS.map((b) => [0, 1, 2].map((p) => fineOf(b, 1, p)))).toEqual([
      [0, 20000, 80000], [0, 12000, 48000], [0, 33000, 132000], [0, 14250, 57000], [0, 15000, 60000],
    ]);
    expect(fineOf(BUILDINGS[DEN]!, 0, 2)).toBe(231000);
    expect(fineOf(BUILDINGS[FAI]!, 2, 2)).toBe(0);
  });

  it("starts in period 1 with $400,000", () => {
    expect(statusText(START)).toBe(
      "Period 1 of 3 (years 1–3). Money available: $400,000. Target: 90% of each building's starting energy use. Bills $446,974 and fines $188,500 a year with this period's choices.",
    );
    expect(buildingLines(START)[MSP]).toBe("Office in Minneapolis: none, energy use 95 kBtu/ft² against a target of 85.5. Fine $28,500 a year.");
    expect(ALL.map((i) => nextStep(START, i)!.label)).toEqual([
      "Office in Atlanta: tune-up (+$50,000)", "School in Seattle: tune-up (+$40,000)", "Hotel in Denver: tune-up (+$60,000)",
      "Office in Minneapolis: tune-up (+$30,000)", "Clinic in Fairbanks: tune-up (+$20,000)",
    ]);
  });

  it("P1: the best plan", () => {
    const s = play(P1);
    expect(isDone(s)).toBe(true);
    expect(periodLines(s)).toEqual([
      "Period 1: Office in Atlanta (tune-up), School in Seattle (tune-up), Hotel in Denver (tune-up), Office in Minneapolis (tune-up) and Clinic in Fairbanks (tune-up, deep retrofit), $340,000. Bills $356,275 and fines $0 a year.",
      "Period 2: Office in Atlanta (deep retrofit), $450,000. Bills $328,987 and fines $59,250 a year.",
      "Period 3: Office in Minneapolis (deep retrofit), $240,000. Bills $315,180 and fines $180,000 a year.",
    ]);
    expect(statusText(s)).toBe("Plan finished. 10-year cost: $5,244,256 (best plan $5,244,256).");
    expect(resultLines(s)).toEqual(["You found the best plan.", LESSON]);
    expect(buildingLines(s)[MSP]).toBe("Office in Minneapolis: deep retrofit, energy use 57 kBtu/ft² against a target of 61.75. Fine $0 a year.");
  });

  it("P2 and P3: tune-ups only, and no retrofits", () => {
    const tune = play([ALL, [], []]);
    expect(statusText(tune)).toBe("Plan finished. 10-year cost: $5,790,020 (best plan $5,244,256).");
    expect(resultLines(tune)[0]).toBe(
      "The best plan: period 1: Office in Atlanta (tune-up), School in Seattle (tune-up), Hotel in Denver (tune-up), Office in Minneapolis (tune-up) and Clinic in Fairbanks (tune-up, deep retrofit); period 2: Office in Atlanta (deep retrofit); period 3: Office in Minneapolis (deep retrofit).",
    );
    expect(statusText(play([[], [], []]))).toBe("Plan finished. 10-year cost: $8,805,240 (best plan $5,244,256).");
    expect(periodLines(play([[], [], []]))[0]).toBe("Period 1: no retrofits, $0. Bills $446,974 and fines $188,500 a year.");
  });

  it("the best plan is unique among the 28,669 the budget allows", () => {
    const plans = allPlans();
    expect(plans).toHaveLength(28669);
    const totals = plans.map(tenYearCost);
    expect(Math.min(...totals)).toBe(5244256);
    expect(totals.filter((t) => t === 5244256)).toHaveLength(1);
    expect(bestPlan().plan).toEqual([[1, 1, 1, 1, 2], [2, 1, 1, 1, 2], [2, 1, 1, 2, 2]]);
  });

  it("the lesson: tune-ups first, then deep retrofits whose payoff window closes soonest; rivals do worse", () => {
    const remaining = (i: number, p: number, from: Level, to: Level) => {
      const b = BUILDINGS[i]!;
      let v = 0;
      for (let q = p; q < 3; q++) v += [3, 3, 4][q]! * (billOf(b, from) + fineOf(b, from, q) - billOf(b, to) - fineOf(b, to, q));
      return v;
    };
    const cost = (i: number, from: Level, to: Level) => (from < 1 && to >= 1 ? BUILDINGS[i]!.tune : 0) + (from < 2 && to >= 2 ? BUILDINGS[i]!.deep : 0);
    type Rule = (p: number, s: PortfolioState) => number[];
    const run = (rule: Rule) => {
      let s = START;
      while (!isDone(s)) {
        for (const i of rule(s.period - 1, s)) if (canBuy(s, i)) s = buy(s, i);
        s = finishPeriod(s);
      }
      return tenYearCost(s.finished.map((f) => f.levels));
    };
    const deadlineFirst: Rule = (p, s) => {
      const tune = ALL.filter((i) => s.levels[i] === 0 && remaining(i, p, 0, 1) > cost(i, 0, 1));
      const deep = ALL.filter((i) => remaining(i, p, 1, 2) > cost(i, 1, 2) && s.levels[i]! < 2)
        .map((i) => ({ i, last: Math.max(...[0, 1, 2].filter((q) => q >= p && remaining(i, q, 1, 2) > cost(i, 1, 2))), net: remaining(i, p, 1, 2) - cost(i, 1, 2) }))
        .sort((a, b) => a.last - b.last || b.net - a.net)
        .map((x) => x.i);
      return [...tune, ...deep];
    };
    expect(run(deadlineFirst)).toBe(5244256);
    // Rival: rank every next step by net saving per dollar each period, only steps that pay back.
    const perDollar: Rule = (p, s) =>
      ALL.flatMap((i) => ([1, 2] as Level[]).filter((to) => to > s.levels[i]!).map((to) => ({ i, to, c: cost(i, s.levels[i]!, to), v: remaining(i, p, s.levels[i]!, to) })))
        .filter((x) => x.v > x.c)
        .sort((a, b) => (b.v - b.c) / b.c - (a.v - a.c) / a.c)
        .flatMap((x) => (x.to === 2 && s.levels[x.i] === 0 ? [x.i, x.i] : [x.i]));
    expect(run(perDollar)).toBe(5281101);
    // Rival: deep retrofit everywhere, worst energy use first (tune-up then deep, as money allows).
    const worstFirst: Rule = () => [...ALL].sort((a, b) => BUILDINGS[b]!.eui - BUILDINGS[a]!.eui).flatMap((i) => [i, i]);
    expect(run(worstFirst)).toBeGreaterThan(5244256);
    // The Seattle school's deep retrofit never pays for itself; Atlanta's stops paying if left to period 3, Minneapolis's doesn't.
    expect([0, 1, 2].map((p) => remaining(SEA, p, 1, 2) > cost(SEA, 1, 2))).toEqual([false, false, false]);
    expect(remaining(ATL, 2, 1, 2) > cost(ATL, 1, 2)).toBe(false);
    expect(remaining(MSP, 2, 1, 2) > cost(MSP, 1, 2)).toBe(true);
  });

  it("money carries over, unaffordable steps are refused, a period can start over, nothing happens once finished", () => {
    const s = buy(buy(buy(START, DEN), DEN), ATL); // hotel tune-up $60,000 then deep $720,000 is refused
    expect(s.levels).toEqual([1, 0, 1, 0, 0]);
    expect(s.bank).toBe(290000);
    expect(canBuy(s, DEN)).toBe(false);
    expect(restartPeriod(s)).toEqual(START);
    expect(finishPeriod(s).bank).toBe(690000);
    const done = play(P1);
    expect(finishPeriod(done)).toBe(done);
    expect(restartPeriod(done)).toBe(done);
    expect(ALL.some((i) => nextStep(done, i))).toBe(false);
  });
});
