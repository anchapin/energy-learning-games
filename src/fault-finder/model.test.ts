// Fault Finder (#27). Expected values hand-copied from an independent Python oracle (specs/fault-finder.md).
import { describe, expect, it } from "vitest";
import april from "../../data/noaa-msp-april-15-hourly-normals.json";
import { ANSWER, CASES, choose, day, feedbackText, lessonText, START, statusText, trendLines, waste, type Answers } from "./model";

const play = (...picks: [number, number][]): Answers => picks.reduce((a, [i, k]) => choose(a, i, k), START);
const ALL_RIGHT = play(...CASES.map((c, i): [number, number] => [i, ANSWER[c]]));

describe("Fault Finder", () => {
  it("April 15 data: 24 hourly normals, all below 55°F, so the economizer only ever mixes", () => {
    expect(april.april_15_f).toHaveLength(24);
    expect(Math.min(...april.april_15_f)).toBe(39.4);
    expect(Math.max(...april.april_15_f)).toBe(54);
  });

  it("waste per day matches the oracle", () => {
    expect(waste("override")).toEqual({ heatKbtu: 622, coolKbtu: 622, fanKwh: 0 });
    expect(waste("normal")).toEqual({ heatKbtu: 0, coolKbtu: 0, fanKwh: 0 });
    expect(waste("schedule")).toEqual({ heatKbtu: 0, coolKbtu: 0, fanKwh: 36 });
    expect(waste("damper")).toEqual({ heatKbtu: 316, coolKbtu: 0, fanKwh: 0 });
  });

  it("trend lines match the oracle", () => {
    expect(trendLines("normal")).toEqual([
      "00:00: outdoor 43.5°F, fan off.",
      "03:00: outdoor 41.0°F, fan off.",
      "06:00: outdoor 39.4°F, mixed air 55.0°F, supply air 55.0°F, outdoor-air damper 52%, heating valve 0%, cooling valve 0%.",
      "09:00: outdoor 45.6°F, mixed air 55.0°F, supply air 55.0°F, outdoor-air damper 64%, heating valve 0%, cooling valve 0%.",
      "12:00: outdoor 51.3°F, mixed air 55.0°F, supply air 55.0°F, outdoor-air damper 82%, heating valve 0%, cooling valve 0%.",
      "15:00: outdoor 54.0°F, mixed air 55.0°F, supply air 55.0°F, outdoor-air damper 94%, heating valve 0%, cooling valve 0%.",
      "18:00: outdoor 52.3°F, fan off.",
      "21:00: outdoor 47.8°F, fan off.",
    ]);
    expect(trendLines("override")[2]).toBe("06:00: outdoor 39.4°F, mixed air 55.0°F, supply air 55.0°F, outdoor-air damper 52%, heating valve 30%, cooling valve 48%.");
    expect(trendLines("damper")[2]).toBe("06:00: outdoor 39.4°F, mixed air 39.4°F, supply air 55.0°F, outdoor-air damper 20%, heating valve 39%, cooling valve 0%.");
    expect(trendLines("schedule")[0]).toBe("00:00: outdoor 43.5°F, mixed air 55.0°F, supply air 55.0°F, outdoor-air damper 60%, heating valve 0%, cooling valve 0%.");
  });

  it("the lesson: each signature appears in its own case and in no other", () => {
    const bothValves = (c: (typeof CASES)[number]) => day(c).some((x) => x.heat > 0 && x.cool > 0);
    const mixedFollowsOutdoor = (c: (typeof CASES)[number]) => day(c).filter((x) => x.fan).every((x) => Math.abs(x.mixed - x.oat) < 1e-9 && x.damper === 0.2);
    const fanAtNight = (c: (typeof CASES)[number]) => day(c).some((x, h) => x.fan && (h < 6 || h >= 18));
    expect(CASES.filter(bothValves)).toEqual(["override"]);
    expect(CASES.filter(mixedFollowsOutdoor)).toEqual(["damper"]);
    expect(CASES.filter(fanAtNight)).toEqual(["schedule"]);
    expect(day("normal").every((x) => x.heat === 0 && x.cool === 0)).toBe(true);
  });

  it("feedback, status and lesson (F1–F4)", () => {
    expect(feedbackText("override", 0)).toBe("");
    expect(feedbackText("override", 1)).toBe(
      "Right. Both valves are open in the same hours: heating 30% and cooling 48%. It wastes 622 kBtu of heating and 622 kBtu of cooling a day.",
    );
    expect(feedbackText("normal", 2)).toBe("Not this one. Every reading here is what the controls should do.");
    expect(feedbackText("damper", 2)).toBe(
      "Right. Mixed air follows outdoor air while the damper command says 20%: the damper is stuck open. It wastes 316 kBtu of heating a day.",
    );
    expect(feedbackText("schedule", 3)).toBe(
      "Right. The fan runs all night: the unit is on an all-day schedule. It wastes 36 kWh of fan energy a day, and it ventilates an empty building all night.",
    );
    expect(statusText(START)).toBe("Diagnosed correctly: 0 of 4. Right on the first try: 0.");
    expect(statusText(play([0, 1], [1, 2]))).toBe("Diagnosed correctly: 1 of 4. Right on the first try: 1.");
    expect(statusText(ALL_RIGHT)).toBe("Diagnosed correctly: 4 of 4. Right on the first try: 4. All four: well done.");
    expect(lessonText(play([0, 1], [1, 4], [2, 3]))).toBe("");
    expect(lessonText(ALL_RIGHT)).toMatch(/^Each fault leaves a signature/);
  });

  it("only the first answer per case counts, so trying every option scores nothing", () => {
    const guessed = play(...[0, 1, 2, 3].flatMap((i): [number, number][] => [1, 2, 3, 4].map((k) => [i, k])), ...CASES.map((c, i): [number, number] => [i, ANSWER[c]]));
    expect(statusText(guessed)).toBe("Diagnosed correctly: 4 of 4. Right on the first try: 1. All four: well done.");
    expect(choose(play([0, 2]), 0, 1).first).toEqual([2, 0, 0, 0]);
  });
});
