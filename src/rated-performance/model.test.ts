// Rated Performance (specs/rated-performance.md). Expected values hand-copied from an independent oracle of the spec.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  allChoices, baseline, bestPoints, bestText, costOf, DISCLAIMER, GROUPS, modelLines, percentBetter, points, proposed, QUIZ,
  quizFeedback, quizPrompt, quizScoreText, START, statusText, unregulatedText, type Choice,
} from "./model";

const R2: Choice = { ...START, lpd: 2, cop: 1 }; // 0.5 W/ft², COP 3.0, typical use
const withUse = (c: Choice, use: number): Choice => ({ ...c, use });

describe("Rated Performance model", () => {
  it("R1: the reference design earns nothing", () => {
    expect(baseline(START)).toEqual({ heating: 23.5, lighting: 20.5, plug: 20, total: 64 });
    expect(proposed(START)).toEqual(baseline(START));
    expect(statusText(START)).toBe("0 of 5 points. Proposed 64.0 MMBtu/yr vs baseline 64.0: 0.0% better. Cost $0 of $6,000 budget.");
  });

  it("R2: lighting and heat pump upgrades, typical use", () => {
    expect(proposed(R2)).toEqual({ heating: 19.6, lighting: 10.2, plug: 20, total: 49.8 });
    expect(statusText(R2)).toBe("4 of 5 points. Proposed 49.8 MMBtu/yr vs baseline 64.0: 22.2% better. Cost $5,500 of $6,000 budget.");
    expect(modelLines(R2)).toEqual([
      "Baseline: heating 23.5, lighting 20.5, plug and process 20.0, total 64.0 MMBtu/yr.",
      "Proposed: heating 19.6, lighting 10.2, plug and process 20.0, total 49.8 MMBtu/yr.",
    ]);
  });

  it("R3/R4: the same design scores differently with heavier or lighter plug loads", () => {
    expect([percentBetter(withUse(R2, 2)), points(withUse(R2, 2))]).toEqual([16.9, 3]);
    expect([percentBetter(withUse(R2, 0)), points(withUse(R2, 0))]).toEqual([26.3, 5]);
    for (const use of [0, 1, 2]) {
      expect(unregulatedText(withUse(R2, use))).toMatch(/Without them this design would be 32\.3% better instead of/);
    }
    expect(unregulatedText(withUse(R2, 2))).toBe(
      "Plug and process loads: 40.0 MMBtu/yr in both models. Without them this design would be 32.3% better instead of 16.9%.",
    );
    expect(unregulatedText(START)).toBe("Plug and process loads: 20.0 MMBtu/yr in both models.");
  });

  it("R5: over budget earns no points", () => {
    const r5: Choice = { ...START, window: 1, air: 1 };
    expect(costOf(r5)).toBe(7500);
    expect(points(r5)).toBe(0);
    expect(statusText(r5)).toMatch(/^Over budget\. Proposed .* Cost \$7,500 of \$6,000 budget\.$/);
  });

  it("most points possible: 5, 4, 3 by use, and the same designs reach them", () => {
    expect([0, 1, 2].map(bestPoints)).toEqual([5, 4, 3]);
    expect(allChoices(1)).toHaveLength(2 * 2 * 2 * 3 * 3);
    expect(bestText(R2)).toBe("Most points possible here: 4 of 5. You reached the most points possible here.");
    expect(bestText(START)).toBe("Most points possible here: 4 of 5.");
    for (const use of [0, 1, 2]) expect(points(withUse(R2, use))).toBe(bestPoints(use));
  });

  it("baseline uses reference values whatever the design, except plug loads", () => {
    for (const c of allChoices(2)) expect(baseline(c)).toEqual(baseline(withUse(START, 2)));
    expect(baseline(withUse(START, 0)).plug).toBe(10);
  });

  it("RP-1 quiz: regulated inputs take the reference value; plug loads are the same as proposed", () => {
    expect(QUIZ.map((q) => q.answer)).toEqual(["reference", "reference", "reference", "reference", "reference", "same"]);
    expect(quizFeedback("walls", "reference")).toBe("Right: this is a regulated input, so the baseline uses the method's fixed reference value for walls and every design is measured against the same yardstick.");
    expect(quizFeedback("walls", "same")).toMatch(/^Not quite: .*grade itself\.$/);
    expect(quizFeedback("plug", "same")).toMatch(/^Right: plug and process loads are unregulated/);
    expect(quizFeedback("plug", "reference")).toMatch(/^Not quite: plug and process loads are unregulated/);
    expect(quizScoreText({ walls: "reference", plug: "reference" })).toBe("Baseline rules: 1 of 6 right.");
    expect(quizPrompt(0)).toBe("Input 1 of 6: Walls. What does the baseline model use?");
    expect(quizPrompt(5)).toBe("Input 6 of 6: Plug and process loads. What does the baseline model use?");
    expect(quizPrompt(6)).toBe("Baseline set up: all six inputs answered.");
  });

  it("RP-7: names no rating system or standard and says what is illustrative", () => {
    const text = readFileSync("src/rated-performance/strings.ts", "utf8"); // every player-facing string (#31)
    expect(text).not.toMatch(/LEED|ASHRAE|90\.1|Appendix G|ENERGY STAR|USGBC|IECC/i);
    expect(DISCLAIMER).toMatch(/not any official method or rating system/);
    expect(DISCLAIMER).toMatch(/illustrative/);
  });
});
