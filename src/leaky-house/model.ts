// Leaky House model: see specs/leaky-house.md. Pure and shared by every build (LH-8).

export type Option = { readonly id: string; readonly label: string; readonly cost: number };
export type EnvelopeOption = Option & { readonly u: number }; // Btu/h·ft²·°F
export type AirOption = Option & { readonly ach: number }; // air changes per hour
// hdd: NOAA 1991-2020 heating degree-day normal (base 65 °F) for `station`; see specs/leaky-house.md and data/.
export type Level = {
  readonly id: string;
  readonly name: string;
  readonly station: string;
  readonly hdd: number;
  readonly budget: number;
  readonly target: number;
};
export type HeatLoss = { walls: number; windows: number; air: number; total: number }; // MMBtu/yr
export type Outcome = "win" | "too-leaky" | "over-budget";
export type Result = { loss: HeatLoss; cost: number; outcome: Outcome };

function deepFreeze<T>(value: T): T {
  if (value && typeof value === "object") {
    for (const v of Object.values(value)) deepFreeze(v);
    Object.freeze(value);
  }
  return value;
}

export const WALL_AREA = 1600; // ft²
export const WINDOW_AREA = 300; // ft²
export const VOLUME = 16000; // ft³
const AIR_HEAT_CAPACITY = 0.018; // Btu/ft³·°F

// U-values, air-change rates and costs are illustrative teaching values, not measured data (LH-7).
export const WALLS = deepFreeze([
  { id: "r7", label: "R-7 (existing)", u: 0.14, cost: 0 },
  { id: "r13", label: "R-13", u: 0.077, cost: 4000 },
  { id: "r21", label: "R-21", u: 0.048, cost: 7000 },
] as const satisfies readonly EnvelopeOption[]);
export const WINDOWS = deepFreeze([
  { id: "single", label: "Single pane (existing)", u: 1.0, cost: 0 },
  { id: "double", label: "Double pane", u: 0.5, cost: 6000 },
  { id: "triple", label: "Triple pane", u: 0.25, cost: 11000 },
] as const satisfies readonly EnvelopeOption[]);
export const AIR_SEALING = deepFreeze([
  { id: "leaky", label: "Leaky, 1.0 ACH (existing)", ach: 1.0, cost: 0 },
  { id: "sealed", label: "Sealed, 0.5 ACH", ach: 0.5, cost: 1500 },
  { id: "tight", label: "Tight, 0.25 ACH", ach: 0.25, cost: 4000 },
] as const satisfies readonly AirOption[]);
export const LEVELS = deepFreeze([
  { id: "atlanta", name: "Atlanta", station: "USW00013874", hdd: 2530.9, budget: 14000, target: 30 },
  { id: "seattle", name: "Seattle", station: "USW00024233", hdd: 4375.8, budget: 10000, target: 55 },
  { id: "denver", name: "Denver", station: "USW00003017", hdd: 5862.0, budget: 15000, target: 60 },
  { id: "minneapolis", name: "Minneapolis", station: "USW00014922", hdd: 7399.0, budget: 22000, target: 60 },
  { id: "fairbanks", name: "Fairbanks", station: "USW00026411", hdd: 13419.8, budget: 19000, target: 115 },
] as const satisfies readonly Level[]);

export type WallId = (typeof WALLS)[number]["id"];
export type WindowId = (typeof WINDOWS)[number]["id"];
export type AirId = (typeof AIR_SEALING)[number]["id"];
export type LevelId = (typeof LEVELS)[number]["id"];
export type Design = { readonly wall: WallId; readonly window: WindowId; readonly air: AirId };

export const DEFAULT_DESIGN: Design = deepFreeze({ wall: WALLS[0].id, window: WINDOWS[0].id, air: AIR_SEALING[0].id });
export const DISCLAIMER =
  "Simplified model: heating only (no cooling, sun or internal gains). Heating degree-days are real 1991–2020 climate normals (sources in the project's spec); insulation values, air leakage and costs are illustrative, not measured data.";

const find = <T extends Option>(opts: readonly T[], id: string, kind: string): T => {
  const o = opts.find((x) => x.id === id);
  if (!o) throw new Error(`Unknown ${kind} option: ${id}`);
  return o;
};

export const levelById = (id: LevelId | (string & {})): Level => {
  const l = LEVELS.find((x) => x.id === id);
  if (!l) throw new Error(`Unknown level: ${id}`);
  return l;
};

export function heatLoss(d: Design, hdd: number): HeatLoss {
  // Each path is rounded to 0.1 and the total is their sum, so the numbers on screen always add up (LH-3).
  const toMMBtu = (ua: number) => Math.round((ua * hdd * 24) / 1e5) / 10;
  const walls = toMMBtu(WALL_AREA * find(WALLS, d.wall, "wall").u);
  const windows = toMMBtu(WINDOW_AREA * find(WINDOWS, d.window, "window").u);
  const air = toMMBtu(AIR_HEAT_CAPACITY * VOLUME * find(AIR_SEALING, d.air, "air").ach);
  return { walls, windows, air, total: Math.round((walls + windows + air) * 10) / 10 };
}

export const costOf = (d: Design): number =>
  find(WALLS, d.wall, "wall").cost + find(WINDOWS, d.window, "window").cost + find(AIR_SEALING, d.air, "air").cost;

export function evaluate(d: Design, level: Level): Result {
  const loss = heatLoss(d, level.hdd);
  const cost = costOf(d);
  const outcome: Outcome = cost > level.budget ? "over-budget" : loss.total > level.target ? "too-leaky" : "win";
  return { loss, cost, outcome };
}

export const allDesigns = (): Design[] =>
  WALLS.flatMap((w) => WINDOWS.flatMap((g) => AIR_SEALING.map((a) => ({ wall: w.id, window: g.id, air: a.id }))));

const HEADLINE: Record<Outcome, string> = { win: "Target met!", "too-leaky": "Still too leaky.", "over-budget": "Over budget." };
const usd = (n: number) => `$${n.toLocaleString("en-US")}`;
export const mmbtu = (n: number) => n.toFixed(1);

export const outcomeText = (r: Result, level: Level): string =>
  `${HEADLINE[r.outcome]} Heating load ${mmbtu(r.loss.total)} MMBtu/yr (target ${level.target}). ` +
  `Cost ${usd(r.cost)} of ${usd(level.budget)} budget.`;

export const breakdownLines = (loss: HeatLoss): string[] => [
  `Walls: ${mmbtu(loss.walls)} MMBtu/yr`,
  `Windows: ${mmbtu(loss.windows)} MMBtu/yr`,
  `Air leaks: ${mmbtu(loss.air)} MMBtu/yr`,
  `Total: ${mmbtu(loss.total)} MMBtu/yr`,
];

// ---- Feedback: par and stars (LH-10), change text (LH-11), debrief (LH-12), prediction (LH-13), glossary (LH-14)

const PATHS = [
  { key: "wall", opts: WALLS, noun: "walls", lossKey: "walls" },
  { key: "window", opts: WINDOWS, noun: "windows", lossKey: "windows" },
  { key: "air", opts: AIR_SEALING, noun: "air sealing", lossKey: "air" },
] as const;
const LOSS_NAMES = { walls: "walls", windows: "windows", air: "air leaks" } as const;

const winningDesigns = (level: Level) => allDesigns().filter((d) => evaluate(d, level).outcome === "win");

/** Cheapest winning design; ties keep the first in allDesigns order. */
export function parDesign(level: Level): Design {
  const wins = winningDesigns(level);
  if (!wins.length) throw new Error(`Level ${level.id} has no winning design`);
  return wins.reduce((best, d) => (costOf(d) < costOf(best) ? d : best));
}
export const parCost = (level: Level): number => costOf(parDesign(level));
export const parText = (level: Level): string => `Par for this level: ${usd(parCost(level))}`;

export type Stars = 0 | 1 | 2 | 3;
export function stars(r: Result, level: Level): Stars {
  if (r.outcome !== "win") return 0;
  const par = parCost(level);
  return r.cost === par ? 3 : r.cost <= 1.25 * par ? 2 : 1;
}
export function starsText(r: Result, level: Level): string {
  switch (stars(r, level)) {
    case 3: return "3 of 3 stars: you matched par.";
    case 2: return "2 of 3 stars: within 25% of par. Can you match par?";
    case 1: return `1 of 3 stars: par is ${usd(parCost(level))}. Can you win for less?`;
    default: return "";
  }
}

const optionLabel = (key: "wall" | "window" | "air", id: string) =>
  PATHS.find((p) => p.key === key)!.opts.find((o) => o.id === id)!.label;

export function changeText(prev: Design | null, next: Design, level: Level): string {
  if (!prev) return "Change one option to see what it costs per MMBtu/yr saved.";
  const path = PATHS.find((p) => prev[p.key] !== next[p.key]) ?? PATHS[0];
  const label = optionLabel(path.key, next[path.key]);
  const name = `${label} ${path.noun}`;
  const dCost = costOf(next) - costOf(prev);
  // Difference of the shown totals, so it matches the numbers on screen.
  const dLoad = Math.round((heatLoss(prev, level.hdd).total - heatLoss(next, level.hdd).total) * 10) / 10;
  if (dLoad === 0) return `${name}: no change in heating load.`;
  if (dLoad > 0) {
    return `${name}: ${usd(dCost)} more, saves ${mmbtu(dLoad)} MMBtu/yr: ${usd(Math.round(dCost / dLoad))} per MMBtu/yr saved.`;
  }
  return `${name}: saves ${usd(-dCost)}, adds ${mmbtu(-dLoad)} MMBtu/yr.`;
}

const lower = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

export function debriefText(d: Design, level: Level): string {
  const r = evaluate(d, level);
  if (r.outcome !== "win") return "";
  const largest = (loss: HeatLoss) => (["walls", "windows", "air"] as const).reduce((a, b) => (loss[b] > loss[a] ? b : a));
  const biggest = largest(r.loss);
  const start = heatLoss(DEFAULT_DESIGN, level.hdd);
  const startBiggest = largest(start);
  const par = parDesign(level);
  const parWords =
    `${optionLabel("wall", par.wall)} walls, ${lower(optionLabel("window", par.window))} windows and ` +
    `${lower(optionLabel("air", par.air))} air sealing`;
  return (
    `Debrief: the existing house in ${level.name} loses the most heat through ${LOSS_NAMES[startBiggest]} ` +
    `(${mmbtu(start[startBiggest])} of ${mmbtu(start.total)} MMBtu/yr). ` +
    `Your biggest remaining heat loss is ${LOSS_NAMES[biggest]} (${mmbtu(r.loss[biggest])} MMBtu/yr). ` +
    `The cheapest winning design here is ${parWords}, for ${usd(costOf(par))}.` +
    (r.cost === costOf(par) ? " You found it." : "")
  );
}

const upgradesIn = (d: Design) => PATHS.filter((p) => d[p.key] !== DEFAULT_DESIGN[p.key]).length;
export const fewestUpgradesToWin = (level: Level): number => Math.min(...winningDesigns(level).map(upgradesIn));

export const PREDICTION_QUESTION = "Predict: what is the fewest upgrades that can hit the target here?";
const upgrades = (n: number) => `${n} upgrade${n === 1 ? "" : "s"}`;
export function predictionText(level: Level, guess: number): string {
  const n = fewestUpgradesToWin(level);
  return guess === n
    ? `Right: ${upgrades(n)} is the fewest that can win in ${level.name}.`
    : `Not quite: the fewest that can win in ${level.name} is ${upgrades(n)}.`;
}

export const GLOSSARY: readonly string[] = Object.freeze([
  "R-value: resistance to heat flow through insulation; higher insulates better.",
  "U-value: heat flow through a surface, in Btu per hour per square foot per °F; lower is better.",
  "ACH: air changes per hour, how often the house's air leaks out and is replaced.",
  "MMBtu: one million British thermal units, a unit of heat energy.",
  "Heating degree-days: how much colder than 65 °F it is, and for how long, over a year.",
]);

// ---- Predict the next upgrade (LH-15)

export type PathKey = "walls" | "windows" | "air";
/** Heat-loss saving of one step up on each path that is not already at its best option. */
export function nextStepSavings(d: Design, level: Level): Partial<Record<PathKey, number>> {
  const now = heatLoss(d, level.hdd);
  const out: Partial<Record<PathKey, number>> = {};
  for (const p of PATHS) {
    const i = p.opts.findIndex((o) => o.id === d[p.key]);
    const next = p.opts[i + 1];
    if (next) out[p.lossKey] = Math.round((now[p.lossKey] - heatLoss({ ...d, [p.key]: next.id }, level.hdd)[p.lossKey]) * 10) / 10;
  }
  return out;
}

export const NEXT_STEP_QUESTION = "Predict before your next upgrade: one step up on which path shrinks its heat loss most?";

/** The path whose one-step upgrade saves most, or null when every path is at its best. */
export function nextStepBest(d: Design, level: Level): PathKey | null {
  const entries = Object.entries(nextStepSavings(d, level)) as [PathKey, number][];
  return entries.length ? entries.reduce((a, b) => (b[1] > a[1] ? b : a))[0] : null;
}

/** Reveal for a guess; guess null only asks whether the question still applies. */
export function nextStepText(d: Design, level: Level, guess: PathKey | null): string {
  const entries = Object.entries(nextStepSavings(d, level)) as [PathKey, number][];
  if (!entries.length) return "Every path is at its best option.";
  const [best, saving] = entries.reduce((a, b) => (b[1] > a[1] ? b : a)); // no ties occur (unit-tested levels)
  const others = entries.filter(([k]) => k !== best).map(([k, v]) => `${LOSS_NAMES[k]} ${mmbtu(v)}`);
  const detail = `${mmbtu(saving)} MMBtu/yr${others.length ? ` (${others.join(", ")})` : ""}.`;
  if (guess === best) return `Right: one step up on ${LOSS_NAMES[best]} saves the most: ${detail}`;
  if (guess !== null && !entries.some(([k]) => k === guess)) {
    return `Not quite: ${LOSS_NAMES[guess]} are already at their best option. One step up on ${LOSS_NAMES[best]} saves the most: ${detail}`;
  }
  return `Not quite: one step up on ${LOSS_NAMES[best]} saves the most: ${detail}`;
}

/** Where the climate data is cited (LH-16). */
export const DATA_SOURCES_URL = "https://github.com/anchapin/energy-learning-games/blob/main/specs/leaky-house.md#levels";

// ---- House view (LH-17)

/** Arrow length per path as a fraction of the existing house's largest path on this level (0..1). */
export function arrowFractions(loss: HeatLoss, level: Level): Record<PathKey, number> {
  const start = heatLoss(DEFAULT_DESIGN, level.hdd);
  const max = Math.max(start.walls, start.windows, start.air);
  return { walls: loss.walls / max, windows: loss.windows / max, air: loss.air / max };
}

export const houseViewLabel = (loss: HeatLoss): string =>
  `House view: heat-loss arrows. Walls ${mmbtu(loss.walls)}, windows ${mmbtu(loss.windows)}, air leaks ${mmbtu(loss.air)} MMBtu/yr.`;
