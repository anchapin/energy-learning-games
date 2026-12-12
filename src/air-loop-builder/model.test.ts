// Air Loop Builder (#28). Expected values hand-copied from an independent Python oracle (specs/air-loop-builder.md).
import { describe, expect, it } from "vitest";
import days from "../../data/noaa-msp-typical-days-hourly-normals.json";
import { ALL_PLANS, evaluate, hour, isBest, lessonText, START, statusText, VMAX, worstText, ZONES, type Plan } from "./model";

const P = (fan: Plan["fan"], terminals: Plan["terminals"], sat: Plan["sat"], oa: Plan["oa"]): Plan => ({ fan, terminals, sat, oa });
const cost = (p: Plan) => evaluate(p).cost;
const BEST = P("variable", "vav-reheat", "55", "economizer");

describe("Air Loop Builder", () => {
  it("box sizes match the oracle", () => {
    expect(VMAX.core).toBeCloseTo(2396.514, 3);
    expect(VMAX.south).toBeCloseTo(1641.013, 3);
    expect(VMAX.north).toBeCloseTo(771.678, 3);
    expect([days.january_15_f, days.april_15_f, days.july_15_f].map((d) => d.length)).toEqual([24, 24, 24]);
  });

  it("scenarios A1–A6 match the oracle", () => {
    const row = (p: Plan) => {
      const r = evaluate(p);
      return [Number(r.cost.toFixed(4)), r.bad];
    };
    expect(row(START)).toEqual([60.2875, 0]);
    expect(row(BEST)).toEqual([23.9684, 0]);
    expect(row(P("variable", "vav-reheat", "warmest", "economizer"))).toEqual([25.9988, 0]);
    expect(row(P("variable", "vav-only", "55", "economizer"))).toEqual([21.807, 25]);
    expect(row(P("variable", "vav-reheat", "outdoor", "economizer"))).toEqual([27.7919, 25]);
    expect(row(P("constant", "vav-reheat", "55", "economizer"))).toEqual([32.002, 0]);
    const best = evaluate(BEST);
    expect([best.cool, best.heat, best.fan].map((x) => Number(x.toFixed(4)))).toEqual([10.913, 2.5068, 10.5487]);
  });

  it("reheat never supplies air above 95°F, and boxes never exceed their maximum flow", () => {
    for (const p of ALL_PLANS)
      for (const d of [0, 1, 2])
        for (let h = 6; h < 18; h++)
          for (const z of ZONES) {
            const x = hour(p, d, h);
            expect(x.discharge[z]).toBeLessThanOrEqual(95 + 1e-9);
            expect(x.flows[z]).toBeLessThanOrEqual(VMAX[z] + 1e-9);
            expect(x.flows[z]).toBeGreaterThanOrEqual(0.3 * VMAX[z] - 1e-9);
          }
  });

  it("the lesson: no reheat leaves the north and south zones cold in January and April; outdoor reset leaves the core warm", () => {
    const noReheat = ALL_PLANS.filter((p) => p.terminals === "vav-only");
    expect(noReheat.every((p) => evaluate(p).bad > 0)).toBe(true);
    expect(evaluate(P("variable", "vav-only", "55", "economizer")).worst).toEqual({ zone: "north", temp: expect.closeTo(50.05, 2), day: 0, hour: 7 });
    const cold = new Set<string>();
    for (const d of [0, 1, 2]) for (let h = 6; h < 18; h++) for (const z of ZONES) if (hour(P("variable", "vav-only", "55", "economizer"), d, h).temps[z] < 70 - 1e-9) cold.add(`${z}/${d}`);
    expect([...cold].sort()).toEqual(["north/0", "north/1", "south/0", "south/1"]);
    const outdoor = ALL_PLANS.filter((p) => p.sat === "outdoor");
    expect(outdoor.every((p) => evaluate(p).bad > 0)).toBe(true);
    // every outdoor-reset plan leaves the core above 75°F in January, whatever the terminals
    expect(outdoor.every((p) => [6, 7, 8].some((h) => hour(p, 0, h).temps.core > 75))).toBe(true);
  });

  it("the lesson: constant volume costs about 1.75× the best; variable speed and the economizer win every pairing", () => {
    const cv = ALL_PLANS.filter((p) => p.terminals === "cv-reheat" && evaluate(p).bad === 0);
    expect(Math.min(...cv.map(cost))).toBeCloseTo(42.0983, 4);
    expect(Math.min(...cv.map(cost)) / cost(BEST)).toBeGreaterThan(1.7);
    const vav = ALL_PLANS.filter((p) => p.terminals !== "cv-reheat" && p.fan === "variable");
    expect(vav.every((p) => cost(p) < cost({ ...p, fan: "constant" }))).toBe(true);
    const econ = ALL_PLANS.filter((p) => p.oa === "economizer");
    expect(econ.every((p) => cost(p) < cost({ ...p, oa: "minimum" }))).toBe(true);
  });

  it("the lesson: one best plan; the warmest-zone reset, pinned at 56.5°F by the core, costs a little more", () => {
    expect(ALL_PLANS.filter(isBest)).toEqual([BEST]);
    const reset = P("variable", "vav-reheat", "warmest", "economizer");
    expect(cost(reset) - cost(BEST)).toBeCloseTo(2.0303, 4);
    expect(ALL_PLANS.filter((p) => p.sat === "warmest" && p.terminals === "vav-reheat").every((p) => cost(p) > cost({ ...p, sat: "55" }))).toBe(true);
    for (const d of [0, 1, 2]) for (let h = 6; h < 18; h++) expect(hour(reset, d, h).sat).toBeCloseTo(56.545, 3);
  });

  it("status, worst reading and lesson text", () => {
    expect(statusText(START)).toBe(
      "Three typical days cost $60.29: cooling $27.29, heating $11.61, fan $21.38. Zone-hours outside 70–75°F: 0 of 108. Not yet the lowest cost with every zone comfortable.",
    );
    expect(statusText(BEST)).toBe(
      "Three typical days cost $23.97: cooling $10.91, heating $2.51, fan $10.55. Zone-hours outside 70–75°F: 0 of 108. Lowest cost with every zone comfortable, within $1: you found it.",
    );
    expect(worstText(START)).toBe("");
    expect(worstText(P("variable", "vav-only", "55", "economizer"))).toBe("Worst: the north zone at 50.1°F, January 07:00.");
    expect(worstText(P("variable", "vav-reheat", "outdoor", "economizer"))).toBe("Worst: the core at 77.5°F, January 06:00.");
    expect(lessonText(START)).toBe("");
    expect(lessonText(BEST)).toBe(
      "Each piece has a job. VAV boxes with reheat let one supply temperature serve a core that needs cooling all year and perimeter zones that need heat; without reheat the north and south zones go cold in January and April, and constant volume reheats air it has just cooled. A variable-speed fan turns lower airflow into savings, and an economizer cools with outdoor air for free. Resetting supply air by outdoor temperature starves the core of cooling. Here the core also holds a warmest-zone reset at 56.5°F, so it costs a little more.",
    );
  });
});
