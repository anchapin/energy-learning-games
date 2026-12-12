// Rated Performance model: see specs/rated-performance.md. Pure and shared by both builds (RP-10).
import { heatLoss, levelById, type Design as EnvelopeDesign } from "../leaky-house/model";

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
  use: { name: "Building use", options: freeze([
    { value: 10, label: "Light plug loads (10 MMBtu/yr)", cost: 0 },
    { value: 20, label: "Typical plug loads (20 MMBtu/yr)", cost: 0 },
    { value: 40, label: "Heavy plug loads (40 MMBtu/yr)", cost: 0 },
  ] as Opt<number>[]) },
  wall: { name: "Walls", options: freeze([
    { value: "r13", label: "R-13 (reference)", cost: 0 },
    { value: "r21", label: "R-21 (+$3,000)", cost: 3000 },
  ] as Opt<string>[]) },
  window: { name: "Windows", options: freeze([
    { value: "double", label: "Double pane (reference)", cost: 0 },
    { value: "triple", label: "Triple pane (+$5,000)", cost: 5000 },
  ] as Opt<string>[]) },
  air: { name: "Air sealing", options: freeze([
    { value: "sealed", label: "Sealed, 0.5 ACH (reference)", cost: 0 },
    { value: "tight", label: "Tight, 0.25 ACH (+$2,500)", cost: 2500 },
  ] as Opt<string>[]) },
  lpd: { name: "Lighting", options: freeze([
    { value: 1.0, label: "1.0 W/ft² (reference)", cost: 0 },
    { value: 0.7, label: "0.7 W/ft² (+$1,500)", cost: 1500 },
    { value: 0.5, label: "0.5 W/ft² (+$3,000)", cost: 3000 },
  ] as Opt<number>[]) },
  cop: { name: "Heat pump", options: freeze([
    { value: 2.5, label: "COP 2.5 (reference)", cost: 0 },
    { value: 3.0, label: "COP 3.0 (+$2,500)", cost: 2500 },
    { value: 3.5, label: "COP 3.5 (+$5,000)", cost: 5000 },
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
  const head = costOf(c) > BUDGET ? "Over budget." : `${points(c)} of ${MAX_POINTS} points.`;
  return `${head} Proposed ${f1(proposed(c).total)} MMBtu/yr vs baseline ${f1(baseline(c).total)}: ${f1(percentBetter(c))}% better. Cost ${usd(costOf(c))} of ${usd(BUDGET)} budget.`;
}
export const statusTone = (c: Choice): "good" | "bad" => (points(c) > 0 ? "good" : "bad");

const modelLine = (name: string, e: Energy) =>
  `${name}: heating ${f1(e.heating)}, lighting ${f1(e.lighting)}, plug and process ${f1(e.plug)}, total ${f1(e.total)} MMBtu/yr.`;
export const modelLines = (c: Choice): [string, string] => [modelLine("Baseline", baseline(c)), modelLine("Proposed", proposed(c))];

export function unregulatedText(c: Choice): string {
  const plug = proposed(c).plug;
  const head = `Plug and process loads: ${f1(plug)} MMBtu/yr in both models.`;
  const pct = percentBetter(c);
  if (pct <= 0) return head;
  const [b, p] = [baseline(c).total - plug, proposed(c).total - plug];
  return `${head} Without them this design would be ${f1(round1(((b - p) / b) * 100))}% better instead of ${f1(pct)}%.`;
}

export function bestText(c: Choice): string {
  const best = bestPoints(c.use);
  return points(c) === best && costOf(c) <= BUDGET && best > 0
    ? `Most points possible here: ${best} of ${MAX_POINTS}. You reached the most points possible here.`
    : `Most points possible here: ${best} of ${MAX_POINTS}.`;
}

export const POINTS_TEXT = "Points: 5% better earns 1 point, 10% 2, 15% 3, 20% 4, 25% or more 5.";
export const INTRO =
  "Rating systems often award energy points by comparing two models of one building: a baseline built by fixed rules, and your proposed design. First set up the baseline, then design to earn points within the budget.";
export const DISCLAIMER =
  "A simplified teaching version in the style of a performance-rating method, not any official method or rating system. It compares energy use, not energy cost, and counts heating, lighting and plug loads only. The heating degree-days are a real 1991–2020 climate normal (sources in the project's spec); every other value, including floor area, lighting hours, plug loads, reference values, efficiencies, costs and point thresholds, is illustrative.";

// ---- Part 1: baseline rules (RP-1)
export type QuizAnswer = "reference" | "same";
export const QUIZ_QUESTION = "What does the baseline model use?";
export const QUIZ = freeze([
  { id: "walls", label: "Walls", answer: "reference" },
  { id: "windows", label: "Windows", answer: "reference" },
  { id: "air", label: "Air leakage", answer: "reference" },
  { id: "lighting", label: "Lighting power", answer: "reference" },
  { id: "heating", label: "Heating efficiency", answer: "reference" },
  { id: "plug", label: "Plug and process loads", answer: "same" },
] as const);
export type QuizId = (typeof QUIZ)[number]["id"];
export const QUIZ_BUTTONS: readonly { answer: QuizAnswer; label: string }[] = freeze([
  { answer: "reference", label: "Reference value" },
  { answer: "same", label: "Same as proposed" },
]);

export function quizFeedback(id: QuizId, guess: QuizAnswer): string {
  const q = QUIZ.find((x) => x.id === id)!;
  const name = q.label.toLowerCase();
  if (q.answer === "reference") {
    return guess === "reference"
      ? `Right: this is a regulated input, so the baseline uses the method's fixed reference value for ${name} and every design is measured against the same yardstick.`
      : `Not quite: this is a regulated input, so the baseline uses the method's fixed reference value for ${name}. Copying the design would let the design grade itself.`;
  }
  return guess === "same"
    ? "Right: plug and process loads are unregulated, so both models use the same value, whatever the design."
    : "Not quite: plug and process loads are unregulated, so both models use the same value. The design can't change them, so they can't earn or lose points.";
}
export const quizScoreText = (answers: Partial<Record<QuizId, QuizAnswer>>): string =>
  `Baseline rules: ${QUIZ.filter((q) => answers[q.id] === q.answer).length} of ${QUIZ.length} right.`;
/** The quiz prompt for input `i` (0–5), or the closing line once all six are answered. */
export const quizPrompt = (i: number): string =>
  i < QUIZ.length ? `Input ${i + 1} of ${QUIZ.length}: ${QUIZ[i]!.label}. ${QUIZ_QUESTION}` : "Baseline set up: all six inputs answered.";

