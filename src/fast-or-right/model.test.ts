import { describe, expect, it } from "vitest";
import {
  BEST_SCORE,
  CHOICES,
  choose,
  cvrmse,
  debriefText,
  DISCLAIMER,
  finalText,
  full,
  inRange,
  INTRO,
  isFinished,
  next,
  percentError,
  points,
  questionText,
  resultText,
  resultTone,
  ROUNDS,
  START,
  surrogate,
  TRAINING,
  TRAINING_TEXT,
  type ChoiceId,
} from "./model";

describe("full simulation (spec: Model)", () => {
  it("is 1600 / (R + 1) × HDD × 24 / 1e6 with Denver's NOAA normal, rounded to 0.1", () => {
    expect(full(13)).toBe(16.1); // 1600/14 × 5862 × 24 / 1e6 = 16.08
    expect(full(40)).toBe(5.5);
    expect(full(5)).toBe(37.5);
  });
});

describe("surrogate (spec: Model)", () => {
  it("is the least-squares line through the full simulation at R = 11..21", () => {
    expect(TRAINING).toEqual({ min: 11, max: 21 });
    expect(surrogate(13)).toBe(16.2);
    expect(surrogate(40)).toBe(-6.2);
  });

  it("FR-5: CVRMSE inside the training range is under 10%", () => {
    const inside = Array.from({ length: 11 }, (_, i) => 11 + i);
    expect(cvrmse(inside)).toBeLessThan(0.1);
    expect(cvrmse(inside)).toBeCloseTo(0.033, 3);
  });

  it("FR-5: outside the range, percent error grows with distance from it", () => {
    const below = [9, 7, 5, 3].map(percentError);
    const above = [25, 30, 35, 40].map(percentError);
    for (const side of [below, above]) {
      side.forEach((e, i) => i > 0 && expect(e).toBeGreaterThan(side[i - 1]!));
      expect(side[0]).toBeGreaterThan(0.1);
    }
  });

  it("every in-range integer R is right (within 10%); every round outside is wrong", () => {
    for (let r = 11; r <= 21; r++) expect(percentError(r)).toBeLessThanOrEqual(0.1);
    for (const r of ROUNDS.filter((x) => !inRange(x))) expect(percentError(r)).toBeGreaterThan(0.1);
  });
});

describe("rounds (spec: Rounds)", () => {
  it("are R-13, 40, 17, 5, 19, 9 with three inside the range", () => {
    expect(ROUNDS).toEqual([13, 40, 17, 5, 19, 9]);
    expect(ROUNDS.filter(inRange)).toEqual([13, 17, 19]);
  });

  it.each([
    [13, 16.1, 16.2, 0.006],
    [40, 5.5, -6.2, 2.127],
    [17, 12.5, 12.9, 0.032],
    [5, 37.5, 22.9, 0.389],
    [19, 11.3, 11.2, 0.009],
    [9, 22.5, 19.5, 0.133],
  ])("R-%i: full %f, surrogate %f, error %f", (r, f, s, e) => {
    expect(full(r)).toBe(f);
    expect(surrogate(r)).toBe(s);
    expect(percentError(r)).toBeCloseTo(e, 3);
  });
});

describe("scoring (spec: Scoring, FR-6)", () => {
  it("follows the table", () => {
    expect(points("full", 40)).toBe(4);
    expect(points("confident", 13)).toBe(10);
    expect(points("confident", 40)).toBe(-30);
    expect(points("unsure", 13)).toBe(5);
    expect(points("unsure", 40)).toBe(-5);
  });

  it("trusting the surrogate pays off inside the range and not outside", () => {
    for (const r of ROUNDS) {
      if (inRange(r)) expect(points("confident", r)).toBeGreaterThan(points("full", r));
      else expect(points("confident", r)).toBeLessThan(points("full", r));
    }
  });

  it("a confident wrong answer costs more than an unsure one", () => {
    expect(points("confident", 40)).toBeLessThan(points("unsure", 40));
  });

  it("the best strategy scores 42, and no strategy scores more", () => {
    const best = ROUNDS.reduce((s, r) => s + Math.max(...CHOICES.map((c) => points(c.id, r))), 0);
    expect(best).toBe(42);
    expect(BEST_SCORE).toBe(42);
    const play = (pick: (r: number) => ChoiceId) => ROUNDS.reduce((s, r) => s + points(pick(r), r), 0);
    expect(play((r) => (inRange(r) ? "confident" : "full"))).toBe(42);
    expect(play(() => "full")).toBe(24);
    expect(play(() => "confident")).toBe(-60);
  });
});

describe("text (FR-1, FR-3, FR-4, FR-7)", () => {
  it("asks the question", () => {
    expect(questionText(0)).toBe("Round 1 of 6. The client asks: what is the yearly wall heat loss with R-13 walls?");
    expect(TRAINING_TEXT).toBe("The surrogate was trained on walls from R-11 to R-21.");
  });

  it("rejects a round index outside 0..5", () => {
    expect(questionText(5)).toMatch(/^Round 6 of 6\./);
    for (const bad of [6, -1, 1.5]) expect(() => questionText(bad)).toThrow(RangeError);
  });

  it("reveals each kind of result", () => {
    expect(resultText("full", 13)).toBe(
      "Full simulation: 16.1 MMBtu/yr. Exact, but slow: +4 points. The surrogate would have said 16.2 MMBtu/yr, 0.6% off, within 10%.",
    );
    expect(resultText("full", 40)).toBe(
      "Full simulation: 5.5 MMBtu/yr. Exact, but slow: +4 points. The surrogate would have said −6.2 MMBtu/yr, 212.7% off, not within 10%.",
    );
    expect(resultText("confident", 40)).toBe(
      "Surrogate: −6.2 MMBtu/yr. Full simulation: 5.5 MMBtu/yr. 212.7% off, not within 10%. Confident and wrong: −30 points.",
    );
    expect(resultText("confident", 13)).toBe(
      "Surrogate: 16.2 MMBtu/yr. Full simulation: 16.1 MMBtu/yr. 0.6% off, within 10%. Confident and right: +10 points.",
    );
    expect(resultText("unsure", 9)).toBe(
      "Surrogate: 19.5 MMBtu/yr. Full simulation: 22.5 MMBtu/yr. 13.3% off, not within 10%. Flagged as unsure and wrong: −5 points.",
    );
    expect(resultText("unsure", 19)).toBe(
      "Surrogate: 11.2 MMBtu/yr. Full simulation: 11.3 MMBtu/yr. 0.9% off, within 10%. Flagged as unsure and right: +5 points.",
    );
  });

  it("ends with the score and a debrief", () => {
    expect(finalText(42)).toBe("Final score 42 of 42.");
    expect(debriefText()).toBe(
      "Inside its training range the surrogate's CVRMSE is 3.3%. On this game's questions outside the range, it is 50.1%.",
    );
  });

  it("says it is not a real research model", () => {
    expect(DISCLAIMER).toBe(
      "The full simulation here is a one-line heat-loss formula and the surrogate is a straight line fitted to it; neither is a real research model. Degree-days are a real climate normal; other values are illustrative.",
    );
  });

  it("labels the three choices", () => {
    expect(CHOICES.map((c) => c.label)).toEqual(["Run full simulation", "Use surrogate, confident", "Use surrogate, flag as unsure"]);
  });
});

describe("game state (FR-3, FR-4)", () => {
  it("scores a choice once, then moves to the next round", () => {
    let s = START;
    s = choose(s, "confident");
    expect(s).toEqual({ roundIndex: 0, score: 10, answered: "confident" });
    expect(choose(s, "full")).toBe(s); // already answered: ignored
    s = next(s);
    expect(s).toEqual({ roundIndex: 1, score: 10, answered: null });
    expect(next(s)).toBe(s); // not answered yet: ignored
  });

  it("finishes after the sixth answer, and restarts", () => {
    let s = START;
    for (let i = 0; i < 6; i++) {
      s = choose(s, ROUNDS[i]! >= 11 && ROUNDS[i]! <= 21 ? "confident" : "full");
      expect(isFinished(s)).toBe(i === 5);
      if (i < 5) s = next(s);
    }
    expect(s.score).toBe(42);
    expect(next(s)).toBe(s);
    expect(START).toEqual({ roundIndex: 0, score: 0, answered: null });
  });
});

describe("result tone and intro", () => {
  it("is neutral for the full simulation, good when the surrogate is right, bad when wrong", () => {
    expect(resultTone("full", 40)).toBe("neutral");
    expect(resultTone("confident", 13)).toBe("good");
    expect(resultTone("unsure", 13)).toBe("good");
    expect(resultTone("confident", 40)).toBe("bad");
    expect(resultTone("unsure", 9)).toBe("bad");
  });

  it("introduces the game", () => {
    expect(INTRO).toBe(
      "A client asks six questions. For each, run the slow full simulation or ask the instant surrogate model, and say whether you trust it. A confident wrong answer costs the most.",
    );
  });
});
