// Peak Shaver (#26). Expected values hand-copied from an independent Python oracle (specs/peak-shaver.md).
import { describe, expect, it } from "vitest";
import { ALL_PLANS, bestPlan, evaluate, hourlyText, isBest, lessonText, START, statusText, type Plan } from "./model";

const LESSON =
  "Move what can wait out of 16:00–21:00, and spread it so no hour piles up: charge the vans slowly and run the process in the quietest hours. Then let the battery flatten the on-peak window instead of running on a clock. Each demand charge is set by a single hour, so one piled-up hour costs all month.";
const BEST: Plan = { start: 21, rate: 7.2, process: 5, battery: "shave" };
const with_ = (p: Partial<Plan>): Plan => ({ ...BEST, ...p });
const row = (p: Plan) => {
  const r = evaluate(p)!;
  return [r.energy, r.onCharge, r.onKw, r.onAt, r.facCharge, r.facKw, r.facAt, r.bill];
};

describe("Peak Shaver", () => {
  it("scenarios S1–S6 match the oracle", () => {
    expect(row(START)).toEqual([2756, 1041, 69.4, 18, 347, 69.4, 18, 4144]);
    expect(row(BEST)).toEqual([1902, 165, 11, 16, 176, 35.1, 5, 2243]);
    expect(row(with_({ battery: "clock" }))).toEqual([1902, 240, 16, 18, 176, 35.1, 5, 2318]);
    expect(row(with_({ rate: 19.2 }))).toEqual([1902, 165, 11, 16, 247, 49.4, 21, 2314]);
    expect(row(with_({ process: 22 }))).toEqual([1885, 165, 11, 16, 219, 43.7, 0, 2269]);
    expect(row(with_({ process: 17 }))).toEqual([2083, 330, 22, 16, 160, 32, 13, 2573]);
  });

  it("S7: vans from 00:00 at 7.2 kW are not full by 07:00, and only that pair fails", () => {
    expect(evaluate(with_({ start: 0, rate: 7.2 }))).toBeNull();
    expect(ALL_PLANS.filter((p) => evaluate(p) === null).every((p) => p.start === 0 && p.rate === 7.2)).toBe(true);
    expect(ALL_PLANS.filter((p) => evaluate(p) !== null)).toHaveLength(60);
  });

  it("the best plan is unique at $2,243", () => {
    expect(bestPlan()).toEqual(BEST);
    const bills = ALL_PLANS.map((p) => evaluate(p)?.bill).filter((b) => b !== undefined);
    expect(bills.filter((b) => b === 2243)).toHaveLength(1);
  });

  it("the lesson: each rule broken costs more (rivals pinned)", () => {
    const best = (keep: (p: Plan) => boolean) => Math.min(...ALL_PLANS.filter(keep).map((p) => evaluate(p)?.bill ?? Infinity));
    expect(best((p) => p.battery === "clock")).toBe(2318); // the battery on a clock
    expect(best((p) => p.battery === "none")).toBe(2678);
    expect(best((p) => p.rate === 19.2)).toBe(2314); // fast charging
    expect(best((p) => p.process === 22)).toBe(2269); // stacked on the vans
    expect(best((p) => p.process === 17)).toBe(2573); // in the on-peak window
    // "the process in the quietest hours": with the rest of the best plan, 05:00 gives the lowest highest-hour of the day
    const peakWith = (process: number) => evaluate(with_({ process }))!.facKw;
    expect([10, 17, 22, 5].map(peakWith)).toEqual([46, 32, 43.7, 35.1]);
    expect(Math.min(peakWith(10), peakWith(22), peakWith(5))).toBe(peakWith(5)); // 17:00 is lower only by moving load into the on-peak window
  });

  it("the battery keeps energy balance: it delivers at most 40 kWh and buys back what it delivered ÷ 0.9", () => {
    for (const p of ALL_PLANS.filter((q) => q.battery !== "none" && evaluate(q))) {
      const off = evaluate({ ...p, battery: "none" })!.grid;
      const on = evaluate(p)!.grid;
      const delivered = [16, 17, 18, 19, 20].reduce((s, h) => s + off[h]! - on[h]!, 0);
      const bought = [0, 1, 2, 3, 4, 5, 6].reduce((s, h) => s + on[h]! - off[h]!, 0);
      expect(delivered).toBeLessThanOrEqual(40 + 1e-9);
      expect(bought).toBeCloseTo(delivered / 0.9, 9);
    }
    expect(evaluate({ ...START, battery: "shave" })!.energy).toBe(2598); // power-limited: delivers 38 kWh, not 40
  });

  it("status, hourly line and lesson text", () => {
    expect(statusText(START)).toBe(
      "Energy $2,756. On-peak demand $1,041 (69.4 kW at 18:00). Maximum demand $347 (69.4 kW at 18:00). Monthly bill $4,144. Not yet the lowest bill.",
    );
    expect(statusText(BEST)).toBe(
      "Energy $1,902. On-peak demand $165 (11.0 kW at 16:00). Maximum demand $176 (35.1 kW at 05:00). Monthly bill $2,243. Lowest bill: you found it.",
    );
    expect(statusText(with_({ start: 0 }))).toBe("The vans are not full by 07:00. Choose a faster charger or an earlier start.");
    expect(hourlyText(BEST)).toBe(
      "Load by hour (kW): 00:00 28.7 · 01:00 28.7 · 02:00 28.7 · 03:00 28.7 · 04:00 28.7 · 05:00 35.1 · 06:00 33.3 · 07:00 35.0 · 08:00 26.0 · 09:00 28.0 · 10:00 30.0 · 11:00 31.0 · 12:00 31.0 · 13:00 32.0 · 14:00 32.0 · 15:00 31.0 · 16:00 11.0 · 17:00 11.0 · 18:00 11.0 · 19:00 11.0 · 20:00 11.0 · 21:00 25.4 · 22:00 24.4 · 23:00 23.4",
    );
    expect(hourlyText(with_({ start: 0 }))).toBe("");
    expect(lessonText(START)).toBe("");
    expect(lessonText(BEST)).toBe(LESSON);
    expect(isBest(with_({ process: 22 }))).toBe(false);
  });
});
