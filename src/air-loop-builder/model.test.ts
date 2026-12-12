// Air Loop Builder (#28). Expected values hand-copied from an independent Python oracle (specs/air-loop-builder.md).
import { describe, expect, it } from "vitest";
import days from "../../data/noaa-msp-typical-days-hourly-normals.json";
import { ALL_PLANS, evaluate, hour, isBest, lessonText, START, statusText, VMAX, worstText, type Plan } from "./model";

const P = (fan: Plan["fan"], terminals: Plan["terminals"], sat: Plan["sat"], oa: Plan["oa"]): Plan => ({ fan, terminals, sat, oa });
const cost = (p: Plan) => evaluate(p).cost;

describe("Air Loop Builder", () => {
  it("box sizes match the oracle", () => {
    expect(VMAX.core).toBeCloseTo(2396.514, 3);
    expect(VMAX.south).toBeCloseTo(1772.222, 3);
    expect(VMAX.north).toBeCloseTo(1116.776, 3);
    expect([days.january_15_f, days.april_15_f, days.july_15_f].map((d) => d.length)).toEqual([24, 24, 24]);
  });

  it("scenarios A1–A6 match the oracle", () => {
    const row = (p: Plan) => {
      const r = evaluate(p);
      return [Number(r.cost.toFixed(4)), r.bad];
    };
    expect(row(START)).toEqual([76.4281, 0]);
    expect(row(P("variable", "vav-reheat", "55", "economizer"))).toEqual([32.3015, 0]);
    expect(row(P("variable", "vav-reheat", "warmest", "economizer"))).toEqual([33.8893, 0]);
    expect(row(P("variable", "vav-only", "55", "economizer"))).toEqual([21.7505, 41]);
    expect(row(P("variable", "vav-reheat", "outdoor", "economizer"))).toEqual([32.6373, 24]);
    expect(row(P("constant", "vav-reheat", "55", "economizer"))).toEqual([42.0948, 0]);
    const best = evaluate(P("variable", "vav-reheat", "55", "economizer"));
    expect([best.cool, best.heat, best.fan].map((x) => Number(x.toFixed(4)))).toEqual([11.7163, 10.551, 10.0342]);
  });

  it("the lesson: no reheat leaves the north zone cold; outdoor reset leaves the core warm", () => {
    const noReheat = ALL_PLANS.filter((p) => p.terminals === "vav-only");
    expect(noReheat.every((p) => evaluate(p).bad > 0)).toBe(true);
    expect(evaluate(P("variable", "vav-only", "55", "economizer")).worst).toEqual({ zone: "north", temp: expect.closeTo(32.68, 2), day: 0, hour: 7 });
    const outdoor = ALL_PLANS.filter((p) => p.sat === "outdoor");
    expect(outdoor.every((p) => evaluate(p).bad > 0)).toBe(true);
    expect(outdoor.filter((p) => p.terminals !== "vav-only").every((p) => evaluate(p).worst!.zone === "core" && evaluate(p).worst!.day === 0)).toBe(true);
  });

  it("the lesson: constant volume costs ~1.8× the best; variable speed and the economizer win every pairing", () => {
    const cv = ALL_PLANS.filter((p) => p.terminals === "cv-reheat" && evaluate(p).bad === 0);
    expect(Math.min(...cv.map(cost))).toBeCloseTo(56.78, 2);
    expect(Math.min(...cv.map(cost)) / cost(P("variable", "vav-reheat", "55", "economizer"))).toBeGreaterThan(1.7);
    const vav = ALL_PLANS.filter((p) => p.terminals !== "cv-reheat" && p.fan === "variable");
    expect(vav.every((p) => cost(p) < cost({ ...p, fan: "constant" }))).toBe(true);
    const econ = ALL_PLANS.filter((p) => p.oa === "economizer");
    expect(econ.every((p) => cost(p) < cost({ ...p, oa: "minimum" }))).toBe(true);
  });

  it("the lesson: two best plans, a clear gap, and the warmest-zone reset pinned at 56.5°F by the core", () => {
    expect(ALL_PLANS.filter(isBest)).toEqual([P("variable", "vav-reheat", "55", "economizer"), P("variable", "vav-reheat", "warmest", "economizer")]);
    const comfortable = ALL_PLANS.filter((p) => evaluate(p).bad === 0 && !isBest(p)).map(cost);
    expect(Math.min(...comfortable)).toBeCloseTo(41.2617, 4);
    for (const d of [0, 1, 2]) for (let h = 6; h < 18; h++) expect(hour(P("variable", "vav-reheat", "warmest", "economizer"), d, h).sat).toBeCloseTo(56.545, 3);
  });

  it("status, worst reading and lesson text", () => {
    expect(statusText(START)).toBe(
      "Three typical days cost $76.43: cooling $30.00, heating $22.93, fan $23.50. Zone-hours outside 70–75°F: 0 of 108. Not yet the lowest cost with every zone comfortable.",
    );
    expect(statusText(P("variable", "vav-reheat", "55", "economizer"))).toBe(
      "Three typical days cost $32.30: cooling $11.72, heating $10.55, fan $10.03. Zone-hours outside 70–75°F: 0 of 108. Lowest cost with every zone comfortable, within $2: you found it.",
    );
    expect(worstText(START)).toBe("");
    expect(worstText(P("variable", "vav-only", "55", "economizer"))).toBe("Worst: the north zone at 32.7°F, January 07:00.");
    expect(worstText(P("variable", "vav-reheat", "outdoor", "economizer"))).toBe("Worst: the core at 77.5°F, January 06:00.");
    expect(lessonText(START)).toBe("");
    expect(lessonText(P("variable", "vav-reheat", "warmest", "economizer"))).toMatch(/^Each piece has a job\./);
  });
});
