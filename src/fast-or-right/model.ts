// Fast or Right? model (specs/fast-or-right.md). Shared by the prototype and the SceneryStack build.
import { levelById } from "../leaky-house/model";
import { T } from "./strings";

const WALL_AREA = 1600; // ft²
const R_EXTRA = 1; // illustrative films and framing, h·ft²·°F/Btu
const HDD = levelById("denver").hdd; // NOAA 1991–2020 normal, cited in specs/leaky-house.md

const round1 = (v: number) => Math.round(v * 10) / 10;
const exactFull = (r: number) => (WALL_AREA / (r + R_EXTRA)) * HDD * 24 / 1e6;

export const TRAINING = Object.freeze({ min: 11, max: 21 });
export const inRange = (r: number): boolean => r >= TRAINING.min && r <= TRAINING.max;

// Least-squares line through the full simulation at R = 11..21.
const FIT = (() => {
  const xs = Array.from({ length: TRAINING.max - TRAINING.min + 1 }, (_, i) => TRAINING.min + i);
  const ys = xs.map(exactFull);
  const mx = xs.reduce((a, b) => a + b) / xs.length;
  const my = ys.reduce((a, b) => a + b) / ys.length;
  const slope = xs.reduce((s, x, i) => s + (x - mx) * (ys[i]! - my), 0) / xs.reduce((s, x) => s + (x - mx) ** 2, 0);
  return { slope, intercept: my - slope * mx };
})();

/** Shown values, MMBtu/yr, rounded to 0.1. */
export const full = (r: number): number => round1(exactFull(r));
export const surrogate = (r: number): number => round1(FIT.intercept + FIT.slope * r);
export const percentError = (r: number): number => Math.abs(surrogate(r) - full(r)) / full(r);
const isRight = (r: number) => percentError(r) <= 0.1;

export function cvrmse(rs: readonly number[]): number {
  const mse = rs.reduce((s, r) => s + (surrogate(r) - full(r)) ** 2, 0) / rs.length;
  return Math.sqrt(mse) / (rs.reduce((s, r) => s + full(r), 0) / rs.length);
}

export const ROUNDS: readonly number[] = Object.freeze([13, 40, 17, 5, 19, 9]);

export type ChoiceId = "full" | "confident" | "unsure";
export const CHOICES = Object.freeze([
  Object.freeze({ id: "full" as const, label: T.choices.full }),
  Object.freeze({ id: "confident" as const, label: T.choices.confident }),
  Object.freeze({ id: "unsure" as const, label: T.choices.unsure }),
]);

const SCORES = { full: { right: 4, wrong: 4 }, confident: { right: 10, wrong: -30 }, unsure: { right: 5, wrong: -5 } } as const;
export const points = (choice: ChoiceId, r: number): number => SCORES[choice][isRight(r) ? "right" : "wrong"];
export const BEST_SCORE = ROUNDS.reduce((s, r) => s + Math.max(...CHOICES.map((c) => points(c.id, r))), 0);

// Text uses a true minus sign for negatives.
const signed = (v: number, digits = 0) => `${v < 0 ? "−" : ""}${Math.abs(v).toFixed(digits)}`;
const pts = (p: number) => T.points(`${p > 0 ? "+" : ""}${signed(p)}`);
const pct = (e: number) => `${(e * 100).toFixed(1)}%`;

export const TRAINING_TEXT = T.training(TRAINING.min, TRAINING.max);
/** roundIndex is zero-based (0..5). */
export function questionText(roundIndex: number): string {
  const r = ROUNDS[roundIndex];
  if (!Number.isInteger(roundIndex) || r === undefined) throw new RangeError(`No round at index ${roundIndex}`);
  return T.question(roundIndex + 1, ROUNDS.length, r);
}

export function resultText(choice: ChoiceId, r: number): string {
  const p = points(choice, r);
  const right = isRight(r);
  const offBy = T.offBy(pct(percentError(r)), right);
  if (choice === "full") {
    // The surrogate's answer is still shown, so every round teaches whether it could have been trusted.
    return T.resultFull(signed(full(r), 1), pts(p), signed(surrogate(r), 1), offBy);
  }
  return T.resultSurrogate(signed(surrogate(r), 1), signed(full(r), 1), offBy, T.who[choice], right, pts(p));
}

/** Colour of the result box; it repeats what the text says. */
export const resultTone = (choice: ChoiceId, r: number): "good" | "bad" | "neutral" =>
  choice === "full" ? "neutral" : isRight(r) ? "good" : "bad";

export const INTRO = T.intro;

export const scoreText = (score: number): string => T.score(signed(score));
export const finalText = (score: number): string => T.final(signed(score), BEST_SCORE);

const INSIDE = Array.from({ length: TRAINING.max - TRAINING.min + 1 }, (_, i) => TRAINING.min + i);
export const debriefText = (): string =>
  T.debrief(pct(cvrmse(INSIDE)), pct(cvrmse(ROUNDS.filter((r) => !inRange(r)))));

export const DISCLAIMER = T.disclaimer;

// ---- Game state (shared by both builds)

export type State = { readonly roundIndex: number; readonly score: number; readonly answered: ChoiceId | null };
export const START: State = Object.freeze({ roundIndex: 0, score: 0, answered: null });
export const isFinished = (s: State): boolean => s.answered !== null && s.roundIndex === ROUNDS.length - 1;

/** Scores a choice for the current round; ignored once the round is answered. */
export const choose = (s: State, c: ChoiceId): State =>
  s.answered ? s : { ...s, score: s.score + points(c, ROUNDS[s.roundIndex]!), answered: c };

/** Moves to the next round; ignored until the round is answered, and after the last round. */
export const next = (s: State): State =>
  !s.answered || isFinished(s) ? s : { roundIndex: s.roundIndex + 1, score: s.score, answered: null };
