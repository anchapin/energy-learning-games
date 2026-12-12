// Rated Performance model: see specs/rated-performance.md. Pure and shared by both builds (RP-10).
import { heatLoss, levelById, type Design as EnvelopeDesign } from "../leaky-house/model";
import { T } from "./strings";

const HDD = levelById("denver").hdd; // the cited 1991–2020 normal
const FLOOR_AREA = 2000; // ft²
const LIGHT_HOURS = 3000; // h/yr
const BTU_PER_KWH = 3412;
export const BUDGET = 6000;
const TIERS = [[25, 5], [20, 4], [15, 3], [10, 2], [5, 1]] as const; // percent better → points
export const MAX_POINTS = 5;

const round1 = (x: number) => Math.round(x * 10) / 10;
const usd = (n: number) => `$${n.toLocaleString("en-US")}`;
const f1 = (n: number) => n.toFixed(1);

type Opt<T> = { readonly value: T; readonly label: string; readonly cost: number };
const freeze = <T>(x: T): T => Object.freeze(x);
export const GROUPS = freeze({
  use: { name: T.groups.use.name, options: freeze([
    { value: 10, label: T.groups.use.options[0]!, cost: 0 },
    { value: 20, label: T.groups.use.options[1]!, cost: 0 },
    { value: 40, label: T.groups.use.options[2]!, cost: 0 },
  ] as Opt<number>[]) },
  wall: { name: T.groups.wall.name, options: freeze([
    { value: "r13", label: T.groups.wall.options[0]!, cost: 0 },
    { value: "r21", label: T.groups.wall.options[1]!, cost: 3000 },
  ] as Opt<string>[]) },
  window: { name: T.groups.window.name, options: freeze([
    { value: "double", label: T.groups.window.options[0]!, cost: 0 },
    { value: "triple", label: T.groups.window.options[1]!, cost: 5000 },
  ] as Opt<string>[]) },
  air: { name: T.groups.air.name, options: freeze([
    { value: "sealed", label: T.groups.air.options[0]!, cost: 0 },
    { value: "tight", label: T.groups.air.options[1]!, cost: 2500 },
  ] as Opt<string>[]) },
  lpd: { name: T.groups.lpd.name, options: freeze([
    { value: 1.0, label: T.groups.lpd.options[0]!, cost: 0 },
    { value: 0.7, label: T.groups.lpd.options[1]!, cost: 1500 },
    { value: 0.5, label: T.groups.lpd.options[2]!, cost: 3000 },
  ] as Opt<number>[]) },
  cop: { name: T.groups.cop.name, options: freeze([
    { value: 2.5, label: T.groups.cop.options[0]!, cost: 0 },
    { value: 3.0, label: T.groups.cop.options[1]!, cost: 2500 },
    { value: 3.5, label: T.groups.cop.options[2]!, cost: 5000 },
  ] as Opt<number>[]) },
});
export type GroupKey = keyof typeof GROUPS;
/** One option index per group; index 0 is the reference value (and typical use is index 1). */
export type Choice = Readonly<Record<GroupKey, number>>;
export const START: Choice = freeze({ use: 1, wall: 0, window: 0, air: 0, lpd: 0, cop: 0 });
const REFERENCE: Choice = freeze({ ...START });

const value = <K extends GroupKey>(c: Choice, k: K) => GROUPS[k].options[c[k]]!.value;
export type Energy = { heating: number; lighting: number; plug: number; total: number };

function energyOf(c: Choice): Energy {
  const envelope = { wall: value(c, "wall"), window: value(c, "window"), air: value(c, "air") } as EnvelopeDesign;
  const heating = round1(heatLoss(envelope, HDD).total / (value(c, "cop") as number));
  const lighting = round1(((value(c, "lpd") as number) * FLOOR_AREA * LIGHT_HOURS * BTU_PER_KWH) / 1000 / 1e6);
  const plug = value(c, "use") as number;
  return { heating, lighting, plug, total: round1(heating + lighting + plug) };
}
/** The baseline: the method's fixed reference values, with the proposed design's plug and process loads. */
export const baseline = (c: Choice): Energy => energyOf({ ...REFERENCE, use: c.use });
export const proposed = (c: Choice): Energy => energyOf(c);
export const costOf = (c: Choice): number => (Object.keys(GROUPS) as GroupKey[]).reduce((s, k) => s + GROUPS[k].options[c[k]]!.cost, 0);
export const percentBetter = (c: Choice): number => round1(((baseline(c).total - proposed(c).total) / baseline(c).total) * 100);
const tierPoints = (pct: number) => TIERS.find(([t]) => pct >= t)?.[1] ?? 0;
/** Points earned: none when over budget. */
export const points = (c: Choice): number => (costOf(c) > BUDGET ? 0 : tierPoints(percentBetter(c)));

export const allChoices = (use: number): Choice[] =>
  (["wall", "window", "air", "lpd", "cop"] as const).reduce<Choice[]>(
    (all, k) => all.flatMap((c) => GROUPS[k].options.map((_, i) => ({ ...c, [k]: i }))),
    [{ ...START, use }],
  );
export const bestPoints = (use: number): number => Math.max(...allChoices(use).map(points));

export function statusText(c: Choice): string {
  const head = costOf(c) > BUDGET ? T.overBudget : T.pointsHead(points(c), MAX_POINTS);
  return T.status(head, f1(proposed(c).total), f1(baseline(c).total), f1(percentBetter(c)), usd(costOf(c)), usd(BUDGET));
}
export const statusTone = (c: Choice): "good" | "bad" => (points(c) > 0 ? "good" : "bad");

const modelLine = (name: string, e: Energy) => T.modelLine(name, f1(e.heating), f1(e.lighting), f1(e.plug), f1(e.total));
export const modelLines = (c: Choice): [string, string] => [modelLine(T.modelNames.baseline, baseline(c)), modelLine(T.modelNames.proposed, proposed(c))];

export function unregulatedText(c: Choice): string {
  const plug = proposed(c).plug;
  const head = T.unregulated(f1(plug));
  const pct = percentBetter(c);
  if (pct <= 0) return head;
  const [b, p] = [baseline(c).total - plug, proposed(c).total - plug];
  return T.unregulatedWithout(head, f1(round1(((b - p) / b) * 100)), f1(pct));
}

export function bestText(c: Choice): string {
  const best = bestPoints(c.use);
  return points(c) === best && costOf(c) <= BUDGET && best > 0
    ? T.bestReached(best, MAX_POINTS)
    : T.best(best, MAX_POINTS);
}

export const POINTS_TEXT = T.pointsRule;
export const INTRO = T.intro;
export const DISCLAIMER = T.disclaimer;

// ---- Part 1: baseline rules (RP-1)
export type QuizAnswer = "reference" | "same";
export const QUIZ_QUESTION = T.quizQuestion;
export const QUIZ = freeze([
  { id: "walls", label: T.quiz.walls.label, answer: "reference" },
  { id: "windows", label: T.quiz.windows.label, answer: "reference" },
  { id: "air", label: T.quiz.air.label, answer: "reference" },
  { id: "lighting", label: T.quiz.lighting.label, answer: "reference" },
  { id: "heating", label: T.quiz.heating.label, answer: "reference" },
  { id: "plug", label: T.quiz.plug.label, answer: "same" },
] as const);
export type QuizId = (typeof QUIZ)[number]["id"];
export const QUIZ_BUTTONS: readonly { answer: QuizAnswer; label: string }[] = freeze([
  { answer: "reference", label: T.quizButtons.reference },
  { answer: "same", label: T.quizButtons.same },
]);

export function quizFeedback(id: QuizId, guess: QuizAnswer): string {
  const q = QUIZ.find((x) => x.id === id)!;
  const name = T.quiz[q.id].mid;
  if (q.answer === "reference") return guess === "reference" ? T.quizRegulatedRight(name) : T.quizRegulatedWrong(name);
  return guess === "same" ? T.quizUnregulatedRight : T.quizUnregulatedWrong;
}
export const quizScoreText = (answers: Partial<Record<QuizId, QuizAnswer>>): string =>
  T.quizScore(QUIZ.filter((q) => answers[q.id] === q.answer).length, QUIZ.length);
/** The quiz prompt for input `i` (0–5), or the closing line once all six are answered. */
export const quizPrompt = (i: number): string =>
  i < QUIZ.length ? T.quizPrompt(i + 1, QUIZ.length, QUIZ[i]!.label, QUIZ_QUESTION) : T.quizDone;

