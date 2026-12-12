// Setback Showdown (#29). Expected values hand-copied from an independent Python oracle (specs/setback-showdown.md).
import { describe, expect, it } from "vitest";
import january from "../../data/noaa-msp-january-hourly-normals.json";
import { copFullAt } from "../balance-point/model";
import { ALL_PLANS, evaluate, isBest, lessonText, START, statusText, type Plan } from "./model";

const F = (setback: number, recovery = 3, style: Plan["style"] = "jump"): Plan => ({ equip: "furnace", setback, recovery, style });
const H = (setback: number, recovery = 3, style: Plan["style"] = "jump"): Plan => ({ equip: "heatpump", setback, recovery, style });
const row = (p: Plan) => {
  const r = evaluate(p);
  return [r.bill, r.coldSteps, r.stripSteps];
};

describe("Setback Showdown", () => {
  it("January data: 744 hourly normals, 12.2 to 22.6°F", () => {
    expect(january.january_f).toHaveLength(744);
    expect(Math.min(...january.january_f)).toBe(12.2);
    expect(Math.max(...january.january_f)).toBe(22.6);
  });

  it("scenarios T1–T7 match the oracle", () => {
    expect(row(F(0))).toEqual([145, 0, 0]);
    expect(row(F(8, 3))).toEqual([141, 0, 0]);
    expect(row(F(8, 6))).toEqual([139, 496, 0]);
    expect(row(H(0))).toEqual([254, 0, 0]);
    expect(row(H(8, 3))).toEqual([286, 0, 422]);
    expect(row(H(4, 3, "ramp"))).toEqual([251, 0, 3]);
    expect(row(H(4, 4, "ramp"))).toEqual([250, 234, 10]);
  });

  it("every plan's bill and cold steps match the oracle", () => {
    const furnace = [143, 0, 143, 0, 142, 0, 142, 0, 142, 0, 142, 62, 141, 217, 141, 217, 141, 0, 140, 62, 141, 0, 140, 217, 140, 186, 139, 372, 139, 496, 139, 496, 141, 0, 139, 372, 140, 18, 138, 508, 138, 430, 137, 651, 137, 775, 137, 775];
    const heatPump = [265, 0, 251, 0, 264, 0, 250, 234, 263, 57, 257, 282, 262, 372, 262, 372, 286, 0, 264, 352, 285, 14, 269, 486, 283, 316, 275, 592, 282, 627, 282, 627, 289, 0, 278, 615, 295, 172, 286, 734, 301, 559, 294, 810, 300, 922, 300, 922];
    const flat = (equip: Plan["equip"]) =>
      ALL_PLANS.filter((p) => p.equip === equip && p.setback > 0).flatMap((p) => [evaluate(p).bill, evaluate(p).coldSteps]);
    expect(flat("furnace")).toEqual(furnace);
    expect(flat("heatpump")).toEqual(heatPump);
  });

  it("the lesson, furnace: every setback with no cold hours saves, and all of them count as best", () => {
    const none = evaluate(F(0)).bill;
    const ok = ALL_PLANS.filter((p) => p.equip === "furnace" && p.setback > 0 && evaluate(p).coldSteps === 0);
    expect(ok).toHaveLength(8);
    expect(ok.every((p) => evaluate(p).bill < none)).toBe(true);
    expect(ok.every(isBest)).toBe(true);
    expect(isBest(F(0))).toBe(false);
  });

  it("the lesson, heat pump: every jump costs more; only 4°F ramped from 03:00 saves; strips cost 2–3× the heat pump", () => {
    const none = evaluate(H(0)).bill;
    const jumps = ALL_PLANS.filter((p) => p.equip === "heatpump" && p.setback > 0 && p.style === "jump" && evaluate(p).coldSteps === 0);
    expect(jumps.map((p) => evaluate(p).bill)).toEqual([265, 264, 286, 289]);
    expect(jumps.every((p) => evaluate(p).bill > none)).toBe(true);
    expect(ALL_PLANS.filter(isBest).filter((p) => p.equip === "heatpump")).toEqual([H(4, 3, "ramp")]);
    const cops = january.january_f.map(copFullAt);
    expect(Math.min(...cops)).toBeGreaterThan(2);
    expect(Math.max(...cops)).toBeLessThan(3);
  });

  it("status and lesson text", () => {
    expect(statusText(START)).toBe("January gas bill $145, the same as no setback. Cold hours while awake: 0.0. Not yet the lowest bill with no cold hours.");
    expect(statusText(F(8, 3))).toBe("January gas bill $141, $4 less than no setback. Cold hours while awake: 0.0. Lowest bill with no cold hours, within $2: you found it.");
    expect(statusText(H(8, 3))).toBe(
      "January electric bill $286, $32 more than no setback. Cold hours while awake: 0.0. Backup strips on for 42.2 hours. Not yet the lowest bill with no cold hours.",
    );
    expect(statusText(H(4, 3, "ramp"))).toBe(
      "January electric bill $251, $3 less than no setback. Cold hours while awake: 0.0. Backup strips on for 0.3 hours. Lowest bill with no cold hours, within $2: you found it.",
    );
    expect(lessonText(START)).toBe("");
    expect(lessonText(F(4, 4))).toMatch(/^With a furnace, a night setback saves/);
    expect(lessonText(H(4, 3, "ramp"))).toMatch(/^With a heat pump, jumping back to 68°F/);
    expect(lessonText(H(4, 4, "ramp"))).toBe(""); // cheaper, but the family wakes up cold
  });
});
