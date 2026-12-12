// Balance Point (#25). Expected values hand-copied from an independent Python oracle (specs/balance-point.md).
import { describe, expect, it } from "vitest";
import bins from "../../data/noaa-msp-hourly-normals-bins.json";
import { COLD, NORMAL } from "./bins";
import { ALL_DESIGNS, BACKUP_OPTIONS, bestDesign, evaluate, isBest, lessonText, SIZE_OPTIONS, SIZES, START, statusText, tableLines } from "./model";

const LESSON =
  "Size the heat pump to carry the house down to a balance point between 10 and 20°F and let a little backup cover the coldest hours. A smaller unit runs on resistance heat; a bigger one costs more and cycles in mild weather, so it saves almost nothing.";

describe("Balance Point", () => {
  it("temperatures equal the data file, 8,760 hours each", () => {
    expect(NORMAL).toEqual(bins.normal);
    expect(COLD).toEqual(bins.cold);
    expect(NORMAL.reduce((s, [, n]) => s + n, 0)).toBe(8760);
    expect(COLD.reduce((s, [, n]) => s + n, 0)).toBe(8760);
    expect(Math.round(NORMAL.reduce((s, [t, n]) => s + Math.max(0, 65 - t) * n, 0) / 24)).toBe(7298); // heating degree-days
    expect(COLD[0]![0]).toBe(-9);
  });

  it("scenarios B1–B6 match the oracle", () => {
    const r = (size: number, kw: number) => {
      const { bp, cold, kwh, bill, total } = evaluate({ size, kw });
      return [bp, cold, kwh, bill, total];
    };
    expect(r(24000, 0)).toEqual([23.7, 3166, 8562, 1323, 30845]);
    expect(r(24000, 10)).toEqual([23.7, 0, 10346, 1598, 36470]);
    expect(r(30000, 10)).toEqual([16.1, 0, 9420, 1455, 35575]);
    expect(r(30000, 5)).toEqual([16.1, 62, 9420, 1455, 35075]);
    expect(r(36000, 5)).toEqual([9.2, 0, 9361, 1446, 36190]);
    expect(r(48000, 5)).toEqual([-1.7, 0, 9430, 1457, 38855]);
  });

  it("cold hours for every design match the oracle", () => {
    expect(SIZES.map((size) => [0, 5, 10, 15].map((kw) => evaluate({ size, kw }).cold))).toEqual([
      [3166, 515, 0, 0], [2582, 62, 0, 0], [2067, 0, 0, 0], [1434, 0, 0, 0], [632, 0, 0, 0],
    ]);
  });

  it("the best design is unique: 30,000 Btu/h with 10 kW, $35,575", () => {
    expect(bestDesign()).toEqual({ size: 30000, kw: 10 });
    const ok = ALL_DESIGNS.filter((d) => evaluate(d).cold === 0);
    expect(ok).toHaveLength(13);
    expect(ok.filter((d) => evaluate(d).total === 35575)).toHaveLength(1);
  });

  it("the lesson: undersized leans on resistance; oversized cycles and uses more; extra backup only adds cost", () => {
    const bills = SIZES.map((size) => evaluate({ size, kw: 15 }).bill);
    expect(bills).toEqual([1598, 1455, 1446, 1451, 1457]);
    expect(bills[3]! > bills[2]! && bills[4]! > bills[3]!).toBe(true); // bigger than 36,000 uses more energy
    for (const size of SIZES) {
      const covered = [0, 5, 10, 15].filter((kw) => evaluate({ size, kw }).cold === 0);
      const kwh = covered.map((kw) => evaluate({ size, kw }).kwh);
      expect(new Set(kwh).size, `${size}`).toBe(1); // more backup than needed changes nothing but the cost
    }
    expect(evaluate({ size: 30000, kw: 10 }).bp).toBeGreaterThan(10);
    expect(evaluate({ size: 30000, kw: 10 }).bp).toBeLessThan(20);
  });

  it("status, options, table and lesson text", () => {
    expect(statusText(START)).toBe(
      "Balance point 23.7°F. Cold year: 3,166 cold hours. Normal year: 8,562 kWh, $1,323 a year. 15-year cost $30,845. Not yet the lowest cost with no cold hours.",
    );
    expect(statusText({ size: 30000, kw: 10 })).toBe(
      "Balance point 16.1°F. Cold year: 0 cold hours. Normal year: 9,420 kWh, $1,455 a year. 15-year cost $35,575. Lowest cost with no cold hours: you found it.",
    );
    expect(statusText({ size: 48000, kw: 5 })).toMatch(/^Balance point −1\.7°F\./);
    expect(SIZE_OPTIONS).toEqual(["24,000 Btu/h ($11,000)", "30,000 Btu/h ($12,250)", "36,000 Btu/h ($13,500)", "42,000 Btu/h ($14,750)", "48,000 Btu/h ($16,000)"]);
    expect(BACKUP_OPTIONS).toEqual(["None ($0)", "5 kW ($1,000)", "10 kW ($1,500)", "15 kW ($2,000)"]);
    expect(tableLines(START)).toEqual([
      "At -5°F: the house needs 35,000 Btu/h; the heat pump gives 16,000 and the backup 0. Short.",
      "At 5°F: the house needs 30,000 Btu/h; the heat pump gives 18,000 and the backup 0. Short.",
      "At 15°F: the house needs 25,000 Btu/h; the heat pump gives 19,429 and the backup 0. Short.",
      "At 25°F: the house needs 20,000 Btu/h; the heat pump gives 20,857 and the backup 0.",
      "At 35°F: the house needs 15,000 Btu/h; the heat pump gives 22,286 and the backup 0.",
      "At 47°F: the house needs 9,000 Btu/h; the heat pump gives 24,000 and the backup 0.",
    ]);
    expect(tableLines({ size: 30000, kw: 10 })[0]).toBe("At -5°F: the house needs 35,000 Btu/h; the heat pump gives 20,000 and the backup 34,120.");
    expect(lessonText(START)).toBe("");
    expect(lessonText({ size: 30000, kw: 10 })).toBe(LESSON);
    expect(isBest({ size: 30000, kw: 15 })).toBe(false);
  });
});
