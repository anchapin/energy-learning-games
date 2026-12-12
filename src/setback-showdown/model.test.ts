// Setback Showdown (#29). Expected values hand-copied from an independent Python oracle (specs/setback-showdown.md).
import { describe, expect, it } from "vitest";
import january from "../../data/noaa-msp-january-hourly-normals.json";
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
    expect(row(F(8, 4))).toEqual([141, 0, 0]);
    expect(row(F(8, 6))).toEqual([139, 496, 0]);
    expect(row(H(0))).toEqual([235, 0, 0]);
    expect(row(H(8, 3))).toEqual([282, 0, 554]);
    expect(row(H(4, 3, "ramp"))).toEqual([237, 0, 15]);
    expect(row(H(4, 4, "ramp"))).toEqual([239, 189, 50]);
    expect(row(H(8, 3, "ramp"))).toEqual([255, 265, 248]); // the strips let go each time the house catches the rising ramp
  });

  it("every plan's bill and cold steps match the oracle", () => {
    const furnace = [143, 0, 143, 0, 142, 0, 142, 0, 142, 0, 142, 155, 141, 217, 141, 465, 141, 0, 140, 155, 141, 0, 139, 465, 140, 186, 139, 775, 139, 496, 138, 1085, 141, 0, 138, 775, 140, 18, 137, 1085, 138, 430, 136, 1395, 137, 775, 134, 1705];
    const heatPump = [259, 0, 237, 0, 258, 0, 239, 189, 257, 0, 238, 486, 256, 186, 238, 785, 282, 0, 255, 265, 281, 0, 254, 592, 279, 155, 252, 909, 278, 465, 250, 1205, 285, 0, 253, 1117, 293, 0, 258, 1340, 300, 383, 258, 1622, 300, 725, 254, 1934];
    const flat = (equip: Plan["equip"]) =>
      ALL_PLANS.filter((p) => p.equip === equip && p.setback > 0).flatMap((p) => [evaluate(p).bill, evaluate(p).coldSteps]);
    expect(flat("furnace")).toEqual(furnace);
    expect(flat("heatpump")).toEqual(heatPump);
  });

  it("the lesson, furnace: every setback with no cold hours saves; the best start recovery early enough", () => {
    const none = evaluate(F(0)).bill;
    const ok = ALL_PLANS.filter((p) => p.equip === "furnace" && p.setback > 0 && evaluate(p).coldSteps === 0);
    expect(ok).toHaveLength(8);
    expect(ok.every((p) => evaluate(p).bill < none)).toBe(true);
    expect(ALL_PLANS.filter(isBest).filter((p) => p.equip === "furnace")).toEqual([F(4, 4), F(4, 4, "ramp"), F(4, 5), F(8, 3), F(8, 4), F(12, 3)]);
    expect(isBest(F(0))).toBe(false);
    expect(isBest(F(4, 3))).toBe(false); // $142.86 against the lowest $140.56: compared before rounding
  });

  it("the lesson, heat pump: every jump costs more; no setback saves; at best a small ramp breaks even; strips cost 2–3× the heat pump", () => {
    const none = evaluate(H(0)).bill;
    const ok = ALL_PLANS.filter((p) => p.equip === "heatpump" && p.setback > 0 && evaluate(p).coldSteps === 0);
    const jumps = ok.filter((p) => p.style === "jump");
    expect(jumps.map((p) => evaluate(p).bill)).toEqual([259, 258, 257, 282, 281, 285, 293]);
    expect(jumps.every((p) => evaluate(p).bill >= none + 22)).toBe(true); // on rounded bills; the smallest exact gap is $21.96
    const allJumps = ALL_PLANS.filter((p) => p.equip === "heatpump" && p.setback > 0 && p.style === "jump");
    expect(allJumps).toHaveLength(12);
    expect(allJumps.every((p) => evaluate(p).exact > evaluate(H(0)).exact)).toBe(true); // "every jump costs more", cold hours or not
    expect(ok.every((p) => evaluate(p).bill > none)).toBe(true);
    expect(ALL_PLANS.filter(isBest).filter((p) => p.equip === "heatpump")).toEqual([H(0, 3), H(0, 3, "ramp"), H(0, 4), H(0, 4, "ramp"), H(0, 5), H(0, 5, "ramp"), H(0, 6), H(0, 6, "ramp"), H(4, 3, "ramp")]);
    expect(evaluate(H(0)).hpCop).toBeCloseTo(2.5795, 4);
    expect(evaluate(H(8, 3)).hpCop).toBeCloseTo(2.5562, 4); // a run with strips: their heat and kWh stay out of the heat pump's COP
  });

  it("status and lesson text", () => {
    expect(statusText(START)).toBe("January gas bill $145, the same as no setback. Cold hours while awake: 0.0. Not yet the lowest bill with no cold hours.");
    expect(statusText(F(8, 3))).toBe("January gas bill $141, $4 less than no setback. Cold hours while awake: 0.0. Lowest bill with no cold hours, within $2: you found it.");
    expect(statusText(H(0))).toBe(
      "January electric bill $235, the same as no setback. Cold hours while awake: 0.0. Backup strips on for 0.0 hours. Lowest bill with no cold hours, within $2: you found it.",
    );
    expect(statusText(H(8, 3))).toBe(
      "January electric bill $282, $47 more than no setback. Cold hours while awake: 0.0. Backup strips on for 55.4 hours. Not yet the lowest bill with no cold hours.",
    );
    expect(statusText(H(4, 3, "ramp"))).toBe(
      "January electric bill $237, $2 more than no setback. Cold hours while awake: 0.0. Backup strips on for 1.5 hours. Lowest bill with no cold hours, within $2: you found it.",
    );
    expect(lessonText(START)).toBe("");
    expect(lessonText(F(4, 4))).toBe(
      "With a furnace, a night setback saves: the cooler house loses less heat, and the furnace has the power to recover quickly. Just start recovery early enough to be back at 68°F by 06:00.",
    );
    expect(lessonText(H(0))).toBe(
      "With a heat pump, a night setback doesn't pay. Jumping back to 68°F turns on the backup strips, which use two to three times as much electricity for the same heat, so every jump costs more than no setback. A small setback with a slow ramp at best breaks even.",
    );
    expect(lessonText(H(4, 4, "ramp"))).toBe(""); // the ramp is still rising after 06:00, so the family wakes up cold
  });
});
