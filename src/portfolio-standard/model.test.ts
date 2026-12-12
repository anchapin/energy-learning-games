// Portfolio Standard (#24). Expected values hand-copied from an independent Python oracle of specs/portfolio-standard.md.
import { describe, expect, it } from "vitest";
import data from "../../data/eia-2024-prices-emissions.json";
import {
  allPlans, bestPlan, billOf, buildingLines, BUILDINGS, buy, canBuy, COMMERCIAL, finishPeriod, fineOf, isDone, nextStep, periodLines, resultLines, restartPeriod, START,
  statusText, tenYearCost, type Level, type PortfolioState,
} from "./model";

const [ATL, SEA, DEN, MSP, FAI] = [0, 1, 2, 3, 4];
const ALL = [ATL, SEA, DEN, MSP, FAI];
const play = (periods: number[][]): PortfolioState =>
  periods.reduce((s, buys) => finishPeriod(buys.reduce((t, i) => {
    const next = buy(t, i);
    if (next === t) throw new Error(`could not buy for building ${i} in period ${t.period}`);
    return next;
  }, s)), START);
const P1 = [[...ALL, MSP, FAI], [DEN], [ATL]];
const LESSON =
  "Tune up every building first. Then, counting the fines you avoid, spend each period's money right away on the deep retrofits that pay back by year 10, biggest saving first. On energy bills alone none of them pays back; where one doesn't pay back even with the fines avoided, as at the school in Seattle, paying the fine is cheaper.";
const BEST_TEXT =
  "The best plan: period 1: Office in Atlanta (tune-up), School in Seattle (tune-up), Hotel in Denver (tune-up), Office in Minneapolis (tune-up, deep retrofit) and Clinic in Fairbanks (tune-up, deep retrofit); period 2: Hotel in Denver (deep retrofit); period 3: Office in Atlanta (deep retrofit).";
const YEARS = [3, 3, 4];
const costOf = (i: number, from: Level, to: Level) => (from < 1 && to >= 1 ? BUILDINGS[i]!.tune : 0) + (from < 2 && to >= 2 ? BUILDINGS[i]!.deep : 0);
/** Bills (and, unless billsOnly, fines) avoided from period p to year 10 by moving building i from one level to another. */
const avoided = (i: number, p: number, from: Level, to: Level, billsOnly = false) => {
  const b = BUILDINGS[i]!;
  let v = 0;
  for (let q = p; q < 3; q++) v += YEARS[q]! * (billOf(b, from) - billOf(b, to) + (billsOnly ? 0 : fineOf(b, from, q) - fineOf(b, to, q)));
  return v;
};
const pays = (i: number, p: number) => avoided(i, p, 1, 2) > costOf(i, 1, 2);

describe("Portfolio Standard", () => {
  it("prices equal the data file's commercial block", () => {
    expect(COMMERCIAL).toEqual(data.commercial);
  });

  it("bills and fines per building match the oracle", () => {
    expect(BUILDINGS.map((b) => [0, 1, 2].map((l) => billOf(b, l as Level)))).toEqual([
      [109151, 92778, 65490], [47146, 40074, 28288], [140841, 119715, 84505], [55227, 46943, 33136], [94609, 80417, 56765],
    ]);
    expect(BUILDINGS.map((b) => [0, 1, 2].map((p) => fineOf(b, 1, p)))).toEqual([
      [0, 80000, 320000], [0, 48000, 192000], [0, 132000, 528000], [0, 57000, 228000], [0, 60000, 240000],
    ]);
    expect(fineOf(BUILDINGS[DEN]!, 0, 2)).toBe(924000);
    expect(fineOf(BUILDINGS[FAI]!, 2, 2)).toBe(0);
  });

  it("starts in period 1 with $2,000,000", () => {
    expect(statusText(START)).toBe(
      "Period 1 of 3 (years 1–3). Money available: $2,000,000. Target: 90% of each building's starting energy use. Bills $446,974 and fines $754,000 a year with this period's choices.",
    );
    expect(buildingLines(START)[MSP]).toBe("Office in Minneapolis: none, energy use 95 kBtu/ft² against a target of 85.5. Fine $114,000 a year.");
    expect(ALL.map((i) => nextStep(START, i)!.label)).toEqual([
      "Office in Atlanta: tune-up (+$50,000)", "School in Seattle: tune-up (+$40,000)", "Hotel in Denver: tune-up (+$60,000)",
      "Office in Minneapolis: tune-up (+$30,000)", "Clinic in Fairbanks: tune-up (+$20,000)",
    ]);
  });

  it("P1: the best plan", () => {
    const s = play(P1);
    expect(isDone(s)).toBe(true);
    expect(periodLines(s)).toEqual([
      "Period 1: Office in Atlanta (tune-up), School in Seattle (tune-up), Hotel in Denver (tune-up), Office in Minneapolis (tune-up, deep retrofit) and Clinic in Fairbanks (tune-up, deep retrofit), $1,550,000. Bills $342,468 and fines $0 a year.",
      "Period 2: Hotel in Denver (deep retrofit), $2,100,000. Bills $307,258 and fines $128,000 a year.",
      "Period 3: Office in Atlanta (deep retrofit), $1,250,000. Bills $279,970 and fines $192,000 a year.",
    ]);
    expect(statusText(s)).toBe("Plan finished. 10-year cost: $9,121,058 (best plan $9,121,058).");
    expect(resultLines(s)).toEqual(["You found the best plan.", LESSON]);
    expect(buildingLines(s)[MSP]).toBe("Office in Minneapolis: deep retrofit, energy use 57 kBtu/ft² against a target of 61.75. Fine $0 a year.");
  });

  it("P2 and P3: tune-ups only, and no retrofits", () => {
    const tune = play([ALL, [], []]);
    expect(statusText(tune)).toBe("Plan finished. 10-year cost: $11,162,270 (best plan $9,121,058).");
    expect(resultLines(tune)[0]).toBe(BEST_TEXT);
    const none = play([[], [], []]);
    expect(statusText(none)).toBe("Plan finished. 10-year cost: $21,811,740 (best plan $9,121,058).");
    expect(periodLines(none)[0]).toBe("Period 1: no retrofits, $0. Bills $446,974 and fines $754,000 a year.");
  });

  it("the best plan is unique among the 77,310 the budget allows", () => {
    const plans = allPlans();
    expect(plans).toHaveLength(77310);
    const totals = plans.map(tenYearCost);
    expect(Math.min(...totals)).toBe(9121058);
    expect(totals.filter((t) => t === 9121058)).toHaveLength(1);
    expect(bestPlan().plan).toEqual([[1, 1, 1, 2, 2], [1, 1, 2, 2, 2], [2, 1, 2, 2, 2]]);
  });

  describe("the lesson", () => {
    /** Each period: tune up every building, then buy the deep retrofits that pay back counting avoided fines, in `order`, while money lasts. */
    const run = (order: (cands: number[], p: number) => number[], wait = false) => {
      let s = START;
      while (!isDone(s)) {
        const p = s.period - 1;
        for (const i of ALL) if (s.levels[i] === 0) s = buy(s, i);
        let cands = ALL.filter((i) => s.levels[i] === 1 && pays(i, p));
        if (wait) cands = cands.filter((i) => !(p < 2 && pays(i, p + 1))); // hold back retrofits that would still pay next period
        for (const i of order(cands, p)) if (canBuy(s, i)) s = buy(s, i);
        s = finishPeriod(s);
      }
      return tenYearCost(s.finished.map((f) => f.levels));
    };
    const net = (i: number, p: number) => avoided(i, p, 1, 2) - costOf(i, 1, 2);

    it("the rule as the text states it finds the best plan", () => {
      expect(run((c, p) => [...c].sort((a, b) => net(b, p) - net(a, p)))).toBe(9121058);
    });

    it("rivals do worse: per dollar, priciest first, and waiting while a retrofit still pays", () => {
      expect(run((c, p) => [...c].sort((a, b) => net(b, p) / costOf(b, 1, 2) - net(a, p) / costOf(a, 1, 2)))).toBe(9300824);
      expect(run((c) => [...c].sort((a, b) => costOf(b, 1, 2) - costOf(a, 1, 2)))).toBe(9293084);
      expect(run((c, p) => [...c].sort((a, b) => net(b, p) - net(a, p)), true)).toBe(10198442);
    });

    it("on bills alone no deep retrofit pays back; with fines all but Seattle's do", () => {
      for (const i of ALL) for (const p of [0, 1, 2]) expect(avoided(i, p, 1, 2, true) < costOf(i, 1, 2), `building ${i} period ${p}`).toBe(true);
      expect([0, 1, 2].map((p) => pays(SEA, p))).toEqual([false, false, false]);
      for (const i of [ATL, DEN, MSP, FAI]) expect(pays(i, 0), `building ${i}`).toBe(true);
    });
  });

  it("money carries over, unaffordable steps are refused, a period can start over, nothing happens once finished", () => {
    const s = buy(buy(buy(START, DEN), DEN), ATL); // hotel tune-up $60,000; its deep retrofit $2,100,000 is refused
    expect(s.levels).toEqual([1, 0, 1, 0, 0]);
    expect(s.bank).toBe(1890000);
    expect(canBuy(s, DEN)).toBe(false);
    expect(restartPeriod(s)).toEqual(START);
    expect(finishPeriod(s).bank).toBe(3890000);
    const done = play(P1);
    expect(finishPeriod(done)).toBe(done);
    expect(restartPeriod(done)).toBe(done);
    expect(ALL.some((i) => nextStep(done, i))).toBe(false);
  });
});
