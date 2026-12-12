// Retrofit plan (#30, LH-23). Expected values hand-copied from an independent oracle of the spec.
import { describe, expect, it } from "vitest";
import {
  ALL_STEPS, allPlans, bestPlan, billOf, buy, canBuy, finishYear, isDone, isNext, resultLines, restartYear, START_PLAN, statusText, tenYearBills, yearLines,
  type PlanState, type StepId,
} from "./model";

const play = (years: StepId[][]): PlanState =>
  years.reduce((s, steps) => finishYear(steps.reduce((t, id) => {
    const next = buy(t, id);
    if (next === t) throw new Error(`could not buy ${id} in year ${t.year}`);
    return next;
  }, s)), START_PLAN);
const R1: StepId[][] = [["walls:r13", "air:sealed"], ["windows:double"], ["walls:r21", "air:tight"]];
const R2: StepId[][] = [["air:sealed", "air:tight"], ["walls:r13", "walls:r21"], ["windows:double"]];
const R3: StepId[][] = [["windows:double"], ["windows:triple"], ["walls:r13", "walls:r21"]];

describe("Retrofit plan (LH-23)", () => {
  it("starts in year 1 with $6,000 and the Denver bill", () => {
    expect(statusText(START_PLAN)).toBe("Year 1 of 3. Money available: $6,000. Bill with this year's upgrades: $1,458 a year.");
    expect(ALL_STEPS.map((s) => s.label)).toEqual([
      "Walls: R-13 (+$4,000)", "Walls: R-21 (+$3,000)", "Windows: Double pane (+$6,000)", "Windows: Triple pane (+$5,000)",
      "Air sealing: Sealed, 0.5 ACH (+$1,500)", "Air sealing: Tight, 0.25 ACH (+$2,500)",
    ]);
    expect(ALL_STEPS.filter((s) => isNext(START_PLAN, s.id)).map((s) => s.id)).toEqual(["walls:r13", "windows:double", "air:sealed"]);
  });

  it("R1: the best plan", () => {
    const s = play(R1);
    expect(isDone(s)).toBe(true);
    expect(yearLines(s)).toEqual([
      "Year 1: R-13 walls and sealed, 0.5 ACH air sealing, $5,500. Bill $1,019 a year.",
      "Year 2: double pane windows, $6,000. Bill $749 a year.",
      "Year 3: R-21 walls and tight, 0.25 ACH air sealing, $5,500. Bill $536 a year.",
    ]);
    expect(statusText(s)).toBe("Plan finished. 10-year energy bills: $6,056 (best plan $6,056).");
    expect(resultLines(s)).toEqual(["You found the best plan.", "Each year, choose the set of upgrades that gives the lowest bill for the money you have, not just the single biggest saver: unspent money saves nothing, and every saving repeats in each later year."]);
  });

  it("R2: the same final house in another order costs more", () => {
    const s = play(R2);
    expect(yearLines(s)).toEqual([
      "Year 1: tight, 0.25 ACH air sealing, $4,000. Bill $1,070 a year.",
      "Year 2: R-21 walls, $7,000. Bill $805 a year.",
      "Year 3: double pane windows, $6,000. Bill $536 a year.",
    ]);
    expect(s.design).toEqual(play(R1).design);
    expect(statusText(s)).toBe("Plan finished. 10-year energy bills: $6,163 (best plan $6,056).");
    expect(resultLines(s)[0]).toBe(
      "The best plan: year 1: R-13 walls and sealed, 0.5 ACH air sealing; year 2: double pane windows; year 3: R-21 walls and tight, 0.25 ACH air sealing.",
    );
  });

  it("R3 priciest first and R4 no upgrades", () => {
    expect(tenYearBills(play(R3).finished.map((f) => f.design))).toBe(8562);
    const none = play([[], [], []]);
    expect(statusText(none)).toBe("Plan finished. 10-year energy bills: $14,580 (best plan $6,056).");
    expect(yearLines(none)[0]).toBe("Year 1: no upgrades, $0. Bill $1,458 a year.");
  });

  it("the best plan is one of 338 and unique", () => {
    const plans = allPlans();
    expect(plans).toHaveLength(338);
    const totals = plans.map(tenYearBills);
    expect(Math.min(...totals)).toBe(6056);
    expect(totals.filter((t) => t === 6056)).toHaveLength(1);
    expect(bestPlan().total).toBe(6056);
  });

  it("the lesson: each year's lowest affordable bill finds the best plan; savings per dollar does not", () => {
    const plans = allPlans();
    // Year by year, keep only the plans whose house that year has the lowest bill among plans that agree so far.
    let left = plans;
    for (let y = 0; y < 3; y++) {
      const low = Math.min(...left.map((p) => billOf(p[y]!)));
      left = left.filter((p) => billOf(p[y]!) === low);
    }
    expect(left.map(tenYearBills)).toEqual([6056]);
  });

  it("one step at a time, the rival rules do worse: biggest saver $6,857, savings per dollar $6,163 (= R2)", () => {
    // Each year, keep buying the affordable next step that scores highest, then finish the year.
    const greedy = (score: (saving: number, cost: number) => number) => {
      let s = START_PLAN;
      while (!isDone(s)) {
        for (;;) {
          const options = ALL_STEPS.filter((x) => canBuy(s, x.id)).map((x) => ({ x, value: score(billOf(s.design) - billOf(buy(s, x.id).design), x.cost) }));
          if (!options.length) break;
          s = buy(s, options.reduce((a, b) => (b.value > a.value ? b : a)).x.id);
        }
        s = finishYear(s);
      }
      return s;
    };
    expect(tenYearBills(greedy((saving) => saving).finished.map((f) => f.design))).toBe(6857);
    const perDollar = greedy((saving, cost) => saving / cost);
    expect(tenYearBills(perDollar.finished.map((f) => f.design))).toBe(6163);
    expect(perDollar.finished.map((f) => f.design)).toEqual(play(R2).finished.map((f) => f.design));
  });

  it("money carries over, unaffordable steps are refused, and a year can start over", () => {
    expect(canBuy(START_PLAN, "windows:double")).toBe(true);
    const afterWindows = buy(START_PLAN, "windows:double");
    expect(afterWindows.bank).toBe(0);
    expect(canBuy(afterWindows, "air:sealed")).toBe(false);
    expect(buy(afterWindows, "air:sealed")).toBe(afterWindows);
    expect(restartYear(afterWindows)).toEqual(START_PLAN);
    expect(finishYear(buy(START_PLAN, "air:sealed")).bank).toBe(4500 + 6000);
    expect(isNext(buy(START_PLAN, "walls:r13"), "walls:r21")).toBe(true);
    expect(buy(START_PLAN, "walls:r21")).toBe(START_PLAN); // only the next step on a path
  });

  it("does nothing once the plan is finished", () => {
    const s = play(R1);
    expect(finishYear(s)).toBe(s);
    expect(restartYear(s)).toBe(s);
    expect(ALL_STEPS.some((x) => isNext(s, x.id))).toBe(false);
  });
});
