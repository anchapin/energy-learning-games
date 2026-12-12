// Balance Point (#25). Expected values hand-copied from an independent Python oracle (specs/balance-point.md).
import { describe, expect, it } from "vitest";
import bins from "../../data/noaa-msp-hourly-2000-2024-bins.json";
import { TENTHS_C } from "./bins";
import { ALL_DESIGNS, BACKUP_OPTIONS, BACKUPS, backupCost, bestDesign, evaluate, isBest, lessonText, SIZE_OPTIONS, sizeCost, SIZES, START, statusText, tableLines } from "./model";

const LESSON =
  "Go up a size only while 15 years of bill savings beat the extra cost; each size up saves less than the one before. Then add just enough backup to cover the coldest hours on record, and no more.";

describe("Balance Point", () => {
  it("temperatures equal the data file: every hour of 2000–2024", () => {
    expect(TENTHS_C).toEqual(bins.tenths_c);
    expect(TENTHS_C.reduce((s, [, n]) => s + n, 0)).toBe(218391);
    expect(Object.values(bins.hours_per_year).reduce((s, n) => s + n, 0)).toBe(218391);
    expect(Math.min(...Object.values(bins.hours_per_year))).toBeGreaterThan(8600); // no year is badly incomplete
    expect(TENTHS_C[0]![0]).toBe(-333); // −27.9°F
    // Guard against averaged data (the first version's flaw): real weather has cold snaps, about 205 hours a year below 0°F here.
    const belowZeroF = TENTHS_C.filter(([c]) => (c / 10) * 1.8 + 32 < 0).reduce((s, [, n]) => s + n, 0);
    expect(Math.round(belowZeroF / 25)).toBe(205);
  });

  it("scenarios B1–B6 match the oracle", () => {
    const r = (size: number, kw: number) => {
      const { bp, cold, kwh, bill, total } = evaluate({ size, kw });
      return [bp, cold, kwh, bill, total];
    };
    expect(r(24000, 0)).toEqual([23.7, 36426, 7925, 1224, 29360]);
    expect(r(24000, 10)).toEqual([23.7, 2, 11275, 1742, 38630]);
    expect(r(36000, 10)).toEqual([9.2, 0, 9778, 1511, 37665]);
    expect(r(30000, 10)).toEqual([16.1, 0, 10320, 1595, 37675]);
    expect(r(36000, 5)).toEqual([9.2, 334, 9767, 1509, 37135]);
    expect(r(48000, 10)).toEqual([-1.7, 0, 9276, 1433, 38995]);
  });

  it("cold hours for every design match the oracle", () => {
    expect(SIZES.map((size) => BACKUPS.map((kw) => evaluate({ size, kw }).cold))).toEqual([
      [36426, 3305, 2, 0], [22282, 1303, 0, 0], [12977, 334, 0, 0], [7332, 97, 0, 0], [3821, 45, 0, 0],
    ]);
  });

  it("the best design is unique: 36,000 Btu/h with 10 kW, $37,665; 30,000 with 10 kW is $10 behind", () => {
    expect(bestDesign()).toEqual({ size: 36000, kw: 10 });
    const ok = ALL_DESIGNS.filter((d) => evaluate(d).cold === 0);
    expect(ok).toHaveLength(9);
    expect(ok.filter((d) => evaluate(d).total === 37665)).toHaveLength(1);
    expect(evaluate({ size: 30000, kw: 10 }).total - 37665).toBe(10);
  });

  it("the lesson, as stated: size up while savings beat the cost; savings shrink; just enough backup", () => {
    const bills = SIZES.map((size) => evaluate({ size, kw: 15 }).bill);
    expect(bills).toEqual([1742, 1595, 1511, 1462, 1433]);
    const saved = bills.slice(1).map((b, i) => 15 * (bills[i]! - b));
    const extra = SIZES.slice(1).map((s, i) => sizeCost(s) - sizeCost(SIZES[i]!));
    for (let i = 1; i < saved.length; i++) expect(saved[i]!).toBeLessThan(saved[i - 1]!); // each size up saves less
    // the rule: go up while 15 years of savings beat the extra cost
    let k = 0;
    while (k < saved.length && saved[k]! > extra[k]!) k++;
    const size = SIZES[k]!;
    // then the smallest backup with no cold hours
    const kw = BACKUPS.find((b) => evaluate({ size, kw: b }).cold === 0)!;
    expect({ size, kw }).toEqual(bestDesign());
    // more backup than needed only adds cost
    expect(evaluate({ size, kw: 15 }).kwh).toBe(evaluate({ size, kw }).kwh);
    expect(evaluate({ size, kw: 15 }).total - evaluate({ size, kw }).total).toBe(backupCost(15) - backupCost(kw));
  });

  it("status, options, table and lesson text", () => {
    expect(statusText(START)).toBe(
      "Balance point 23.7°F. Cold hours in 25 years: 36,426. Average year: 7,925 kWh, $1,224. 15-year cost $29,360. Not yet the lowest cost with no cold hours.",
    );
    expect(statusText({ size: 36000, kw: 10 })).toBe(
      "Balance point 9.2°F. Cold hours in 25 years: 0. Average year: 9,778 kWh, $1,511. 15-year cost $37,665. Lowest cost with no cold hours: you found it.",
    );
    expect(statusText({ size: 48000, kw: 10 })).toMatch(/^Balance point −1\.7°F\./);
    expect(SIZE_OPTIONS).toEqual(["24,000 Btu/h ($11,000)", "30,000 Btu/h ($12,250)", "36,000 Btu/h ($13,500)", "42,000 Btu/h ($14,750)", "48,000 Btu/h ($16,000)"]);
    expect(BACKUP_OPTIONS).toEqual(["None ($0)", "5 kW ($1,000)", "10 kW ($1,500)", "15 kW ($2,000)"]);
    expect(tableLines(START)).toEqual([
      "At -20°F: the house needs 42,500 Btu/h; the heat pump gives 13,000 and the backup 0. Short.",
      "At -5°F: the house needs 35,000 Btu/h; the heat pump gives 16,000 and the backup 0. Short.",
      "At 5°F: the house needs 30,000 Btu/h; the heat pump gives 18,000 and the backup 0. Short.",
      "At 15°F: the house needs 25,000 Btu/h; the heat pump gives 19,429 and the backup 0. Short.",
      "At 25°F: the house needs 20,000 Btu/h; the heat pump gives 20,857 and the backup 0.",
      "At 35°F: the house needs 15,000 Btu/h; the heat pump gives 22,286 and the backup 0.",
      "At 47°F: the house needs 9,000 Btu/h; the heat pump gives 24,000 and the backup 0.",
    ]);
    expect(tableLines({ size: 36000, kw: 10 })[0]).toBe("At -20°F: the house needs 42,500 Btu/h; the heat pump gives 19,500 and the backup 34,120.");
    expect(lessonText(START)).toBe("");
    expect(lessonText({ size: 36000, kw: 10 })).toBe(LESSON);
    expect(isBest({ size: 36000, kw: 15 })).toBe(false);
  });
});
