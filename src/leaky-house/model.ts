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
  readonly label?: string; // radio label when it differs from the city name (progression levels, #20)
  readonly paths?: readonly PathKey[]; // defaults to walls, windows and air
  readonly cdd?: number; // cooling degree-day normal: present on cooling levels only
  readonly system?: true; // the player also chooses a heating and cooling system; the target is electricity use
};
export type PathKey = "walls" | "windows" | "air" | "roof" | "foundation";
// MMBtu/yr. On cooling levels each path is heating plus cooling, and `heating` and `cooling` give the split.
export type HeatLoss = {
  walls: number;
  windows: number;
  air: number;
  roof?: number;
  foundation?: number;
  total: number;
  heating?: number;
  cooling?: number;
};
export type Outcome = "win" | "too-leaky" | "over-budget";
export type Result = { loss: HeatLoss; cost: number; outcome: Outcome; energy?: number }; // energy: electricity, MMBtu/yr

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
export const ROOF_AREA = 1000; // ft² of ceiling under the attic (#20)
export const FOUNDATION_AREA = 800; // ft² of basement wall (#20)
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
// Effective foundation U-values already allow for the ground being milder than outdoor air (spec: Progression levels).
export const ROOFS = deepFreeze([
  { id: "r11", label: "R-11 (existing)", u: 0.08, cost: 0 },
  { id: "r30", label: "R-30", u: 0.032, cost: 2500 },
  { id: "r49", label: "R-49", u: 0.02, cost: 4500 },
] as const satisfies readonly EnvelopeOption[]);
export const FOUNDATIONS = deepFreeze([
  { id: "none", label: "Uninsulated (existing)", u: 0.15, cost: 0 },
  { id: "r10", label: "R-10", u: 0.06, cost: 3000 },
  { id: "r20", label: "R-20", u: 0.035, cost: 6000 },
] as const satisfies readonly EnvelopeOption[]);
export type SystemOption = Option & { readonly copHeat: number; readonly copCool: number };
export const SYSTEMS = deepFreeze([
  { id: "furnace", label: "Electric furnace and old AC (existing)", copHeat: 1.0, copCool: 2.5, cost: 0 },
  { id: "hp", label: "Heat pump", copHeat: 2.5, copCool: 3.5, cost: 9000 },
  { id: "hp-high", label: "High-efficiency heat pump", copHeat: 3.5, copCool: 4.5, cost: 14000 },
] as const satisfies readonly SystemOption[]);
export const LEVELS = deepFreeze([
  { id: "atlanta", name: "Atlanta", station: "USW00013874", hdd: 2530.9, budget: 14000, target: 30 },
  { id: "seattle", name: "Seattle", station: "USW00024233", hdd: 4375.8, budget: 10000, target: 55 },
  { id: "denver", name: "Denver", station: "USW00003017", hdd: 5862.0, budget: 15000, target: 60 },
  { id: "minneapolis", name: "Minneapolis", station: "USW00014922", hdd: 7399.0, budget: 22000, target: 60 },
  { id: "fairbanks", name: "Fairbanks", station: "USW00026411", hdd: 13419.8, budget: 19000, target: 115 },
] as const satisfies readonly Level[]);
/** Later levels add paths (#20, LH-21); same stations as the cities above. */
export const PROGRESSION = deepFreeze([
  { id: "minneapolis-attic", name: "Minneapolis", label: "Minneapolis: attic", station: "USW00014922", hdd: 7399.0, budget: 21000, target: 67, paths: ["walls", "windows", "air", "roof"] },
  { id: "denver-basement", name: "Denver", label: "Denver: basement", station: "USW00003017", hdd: 5862.0, budget: 9500, target: 102, paths: ["walls", "windows", "air", "roof", "foundation"] },
  { id: "atlanta-summer", name: "Atlanta", label: "Atlanta: summer", station: "USW00013874", hdd: 2530.9, cdd: 2051.0, budget: 14500, target: 55, paths: ["walls", "windows", "air", "roof"] },
  { id: "denver-heat-pump", name: "Denver", label: "Denver: heat pump", station: "USW00003017", hdd: 5862.0, cdd: 849.5, budget: 13500, target: 54, paths: ["walls", "windows", "air", "roof", "foundation"], system: true },
] as const satisfies readonly Level[]);
export const ALL_LEVELS: readonly Level[] = Object.freeze([...LEVELS, ...PROGRESSION]);

export type WallId = (typeof WALLS)[number]["id"];
export type WindowId = (typeof WINDOWS)[number]["id"];
export type AirId = (typeof AIR_SEALING)[number]["id"];
export type RoofId = (typeof ROOFS)[number]["id"];
export type FoundationId = (typeof FOUNDATIONS)[number]["id"];
export type SystemId = (typeof SYSTEMS)[number]["id"];
export type LevelId = (typeof LEVELS)[number]["id"] | (typeof PROGRESSION)[number]["id"];
export type Design = {
  readonly wall: WallId;
  readonly window: WindowId;
  readonly air: AirId;
  readonly roof?: RoofId;
  readonly foundation?: FoundationId;
  readonly system?: SystemId;
};

export const DEFAULT_DESIGN: Design = deepFreeze({ wall: WALLS[0].id, window: WINDOWS[0].id, air: AIR_SEALING[0].id });
export const DISCLAIMER =
  "Simplified model: heating only (no cooling, sun or internal gains). Heating degree-days are real 1991–2020 climate normals (sources in the project's spec); insulation values, air leakage and costs are illustrative, not measured data.";

const find = <T extends Option>(opts: readonly T[], id: string, kind: string): T => {
  const o = opts.find((x) => x.id === id);
  if (!o) throw new Error(`Unknown ${kind} option: ${id}`);
  return o;
};

export const levelById = (id: LevelId | (string & {})): Level => {
  const l = ALL_LEVELS.find((x) => x.id === id);
  if (!l) throw new Error(`Unknown level: ${id}`);
  return l;
};

const BASE_PATHS: readonly PathKey[] = Object.freeze(["walls", "windows", "air"]);
export const pathsOf = (level: Level): readonly PathKey[] => level.paths ?? BASE_PATHS;

// One row per path, in display order: the design key, its options, how its option becomes UA, and its words.
type Path = { key: keyof Design; opts: readonly Option[]; ua: (o: Option) => number; noun: string; title: string; name: string; plural: boolean };
const u = (o: Option) => (o as EnvelopeOption).u;
const PATH: Record<PathKey, Path> = {
  walls: { key: "wall", opts: WALLS, ua: (o) => WALL_AREA * u(o), noun: "walls", title: "Walls", name: "walls", plural: true },
  windows: { key: "window", opts: WINDOWS, ua: (o) => WINDOW_AREA * u(o), noun: "windows", title: "Windows", name: "windows", plural: true },
  air: { key: "air", opts: AIR_SEALING, ua: (o) => AIR_HEAT_CAPACITY * VOLUME * (o as AirOption).ach, noun: "air sealing", title: "Air leaks", name: "air leaks", plural: true },
  roof: { key: "roof", opts: ROOFS, ua: (o) => ROOF_AREA * u(o), noun: "roof", title: "Roof", name: "the roof", plural: false },
  foundation: { key: "foundation", opts: FOUNDATIONS, ua: (o) => FOUNDATION_AREA * u(o), noun: "foundation", title: "Foundation", name: "the foundation", plural: false },
};
const optionOf = (p: PathKey, d: Design): Option => {
  const id = d[PATH[p].key];
  if (id === undefined) throw new Error(`Design has no ${PATH[p].key} option`);
  return find(PATH[p].opts, id, PATH[p].key);
};

/** The paths a design has options for, in display order. */
const pathsInDesign = (d: Design) => (Object.keys(PATH) as PathKey[]).filter((p) => d[PATH[p].key] !== undefined);

const round1 = (x: number) => Math.round(x * 10) / 10;
const sum = (xs: number[]) => round1(xs.reduce((a, b) => a + b, 0));

/** With cdd, each path is its heating plus cooling load (each rounded first) and the split is returned too. */
export function heatLoss(d: Design, hdd: number, paths: readonly PathKey[] = pathsInDesign(d), cdd = 0): HeatLoss {
  // Each path is rounded to 0.1 and the total is their sum, so the numbers on screen always add up (LH-3).
  const toMMBtu = (ua: number, dd: number) => Math.round((ua * dd * 24) / 1e5) / 10;
  const ua = (p: PathKey) => PATH[p].ua(optionOf(p, d));
  if (!cdd) {
    const loss = Object.fromEntries(paths.map((p) => [p, toMMBtu(ua(p), hdd)])) as Record<PathKey, number>;
    return { ...loss, total: sum(paths.map((p) => loss[p])) } as HeatLoss;
  }
  const heat = paths.map((p) => toMMBtu(ua(p), hdd));
  const cool = paths.map((p) => toMMBtu(ua(p), cdd));
  const loss = Object.fromEntries(paths.map((p, i) => [p, round1(heat[i]! + cool[i]!)])) as Record<PathKey, number>;
  return { ...loss, total: sum(paths.map((p) => loss[p])), heating: sum(heat), cooling: sum(cool) } as HeatLoss;
}
const levelLoss = (d: Design, level: Level) => heatLoss(d, level.hdd, pathsOf(level), level.cdd);

const systemOf = (d: Design): SystemOption => find(SYSTEMS, d.system ?? SYSTEMS[0].id, "system");
/** Yearly electricity use on the heat-pump level: each season's load over its COP, rounded, then summed. */
const electricity = (loss: HeatLoss, s: SystemOption) =>
  round1(round1((loss.heating ?? loss.total) / s.copHeat) + round1((loss.cooling ?? 0) / s.copCool));
/** The number the target applies to: electricity use on the heat-pump level, otherwise the total load. */
const metricOf = (r: Result) => r.energy ?? r.loss.total;

const costOver = (d: Design, paths: readonly PathKey[]) => paths.reduce((sum, p) => sum + optionOf(p, d).cost, 0);
/** Sum of the chosen options' costs, over every path (and the system) the design has. */
export const costOf = (d: Design): number => costOver(d, pathsInDesign(d)) + (d.system ? systemOf(d).cost : 0);

/** The existing house: the first option on every path of the level (LH-2). */
export const startDesign = (level: Level): Design => ({
  ...(Object.fromEntries(pathsOf(level).map((p) => [PATH[p].key, PATH[p].opts[0]!.id])) as unknown as Design),
  ...(level.system ? { system: SYSTEMS[0].id } : {}),
});

export function evaluate(d: Design, level: Level): Result {
  const loss = levelLoss(d, level);
  // An option for a path the level lacks has no effect, so it costs nothing.
  const cost = costOver(d, pathsOf(level)) + (level.system ? systemOf(d).cost : 0);
  const energy = level.system ? electricity(loss, systemOf(d)) : undefined;
  const metric = energy ?? loss.total;
  const outcome: Outcome = cost > level.budget ? "over-budget" : metric > level.target ? "too-leaky" : "win";
  return energy === undefined ? { loss, cost, outcome } : { loss, cost, outcome, energy };
}

/** Every combination of options on the level's paths (the original 27 by default). */
export const allDesigns = (level?: Level): Design[] => {
  const designs = (level ? pathsOf(level) : BASE_PATHS).reduce<Design[]>(
    (all, p) => all.flatMap((d) => PATH[p].opts.map((o) => ({ ...d, [PATH[p].key]: o.id }))),
    [{} as Design],
  );
  return level?.system ? designs.flatMap((d) => SYSTEMS.map((s) => ({ ...d, system: s.id }))) : designs;
};

const HEADLINE: Record<Outcome, string> = { win: "Target met!", "too-leaky": "Still too leaky.", "over-budget": "Over budget." };
const usd = (n: number) => `$${n.toLocaleString("en-US")}`;
export const mmbtu = (n: number) => n.toFixed(1);

export const outcomeText = (r: Result, level: Level): string => {
  const cost = `Cost ${usd(r.cost)} of ${usd(level.budget)} budget.`;
  const { heating = 0, cooling = 0 } = r.loss;
  if (r.energy !== undefined) {
    const headline = r.outcome === "too-leaky" ? "Still uses too much energy." : HEADLINE[r.outcome];
    return `${headline} Electricity use ${mmbtu(r.energy)} MMBtu/yr (target ${level.target}); load: heating ${mmbtu(heating)}, cooling ${mmbtu(cooling)} MMBtu/yr. ${cost}`;
  }
  if (level.cdd) {
    return `${HEADLINE[r.outcome]} Heating and cooling load ${mmbtu(r.loss.total)} MMBtu/yr (heating ${mmbtu(heating)}, cooling ${mmbtu(cooling)}; target ${level.target}). ${cost}`;
  }
  return `${HEADLINE[r.outcome]} Heating load ${mmbtu(r.loss.total)} MMBtu/yr (target ${level.target}). ${cost}`;
};

const pathsIn = (loss: HeatLoss) => (Object.keys(PATH) as PathKey[]).filter((p) => loss[p] !== undefined);

export const breakdownLines = (loss: HeatLoss): string[] => [
  ...pathsIn(loss).map((p) => `${PATH[p].title}: ${mmbtu(loss[p]!)} MMBtu/yr`),
  `Total: ${mmbtu(loss.total)} MMBtu/yr`,
];

// ---- Feedback: par and stars (LH-10), change text (LH-11), debrief (LH-12), prediction (LH-13), glossary (LH-14)

const winningDesigns = (level: Level) => allDesigns(level).filter((d) => evaluate(d, level).outcome === "win");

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

export function changeText(prev: Design | null, next: Design, level: Level): string {
  if (!prev) return "Change one option to see what it costs per MMBtu/yr saved.";
  const changed = pathsOf(level).find((p) => prev[PATH[p].key] !== next[PATH[p].key]);
  const name =
    !changed && prev.system !== next.system
      ? systemOf(next).label
      : `${optionOf(changed ?? pathsOf(level)[0]!, next).label} ${PATH[changed ?? pathsOf(level)[0]!].noun}`;
  const [a, b] = [evaluate(prev, level), evaluate(next, level)];
  const dCost = b.cost - a.cost;
  // Difference of the shown numbers the target applies to, so it matches the screen.
  const dLoad = round1(metricOf(a) - metricOf(b));
  if (dLoad === 0) return `${name}: no change in heating load.`;
  if (dLoad > 0) {
    return `${name}: ${usd(dCost)} more, saves ${mmbtu(dLoad)} MMBtu/yr: ${usd(Math.round(dCost / dLoad))} per MMBtu/yr saved.`;
  }
  return `${name}: saves ${usd(-dCost)}, adds ${mmbtu(-dLoad)} MMBtu/yr.`;
}

// Lower-case a label's first letter for mid-sentence use, but not an R-value like "R-30".
const lower = (s: string) => (/^[A-Z][a-z]/.test(s) ? s.charAt(0).toLowerCase() + s.slice(1) : s);
const listWords = (items: string[]) => (items.length > 1 ? `${items.slice(0, -1).join(", ")} and ${items.at(-1)}` : items.join(""));

export function debriefText(d: Design, level: Level): string {
  const r = evaluate(d, level);
  if (r.outcome !== "win") return "";
  const largest = (loss: HeatLoss) => pathsOf(level).reduce((a, b) => (loss[b]! > loss[a]! ? b : a));
  // On cooling levels the path numbers include heat coming in, so say "moves" rather than "loses".
  const [moves, remaining] = level.cdd ? ["moves the most heat (heating and cooling)", "heat flow"] : ["loses the most heat", "heat loss"];
  const biggest = largest(r.loss);
  const start = levelLoss(startDesign(level), level);
  const startBiggest = largest(start);
  const par = parDesign(level);
  const parWords = listWords([
    ...pathsOf(level).map((p, i) => `${i ? lower(optionOf(p, par).label) : optionOf(p, par).label} ${PATH[p].noun}`),
    ...(level.system ? [lower(systemOf(par).label)] : []),
  ]);
  return (
    `Debrief: the existing house in ${level.name} ${moves} through ${PATH[startBiggest].name} ` +
    `(${mmbtu(start[startBiggest]!)} of ${mmbtu(start.total)} MMBtu/yr). ` +
    `Your biggest remaining ${remaining} is ${PATH[biggest].name} (${mmbtu(r.loss[biggest]!)} MMBtu/yr). ` +
    `The cheapest winning design here is ${parWords}, for ${usd(costOf(par))}.` +
    (r.cost === costOf(par) ? " You found it." : "")
  );
}

export const fewestUpgradesToWin = (level: Level): number => {
  const start = startDesign(level);
  const upgradesIn = (d: Design) =>
    pathsOf(level).filter((p) => d[PATH[p].key] !== start[PATH[p].key]).length + (d.system !== start.system ? 1 : 0);
  return Math.min(...winningDesigns(level).map(upgradesIn));
};

export const PREDICTION_QUESTION = "Predict: what is the fewest upgrades that can hit the target here?";
const upgrades = (n: number) => `${n} upgrade${n === 1 ? "" : "s"}`;
export function predictionText(level: Level, guess: number): string {
  const n = fewestUpgradesToWin(level);
  return guess === n
    ? `Right: ${upgrades(n)} is the fewest that can win in ${level.name}.`
    : `Not quite: the fewest that can win in ${level.name} is ${upgrades(n)}.`;
}

/** Terms for the cooling and heat-pump levels, listed after GLOSSARY (LH-14). */
export const MORE_TERMS: readonly string[] = Object.freeze([
  "Cooling degree-days: how much warmer than 65 °F it is, and for how long, over a year.",
  "COP: coefficient of performance, the heat a system moves per unit of electricity it uses; higher is better.",
  "Simple payback: the years it takes for the yearly bill savings to repay the upgrade cost.",
]);

const COOLING_DISCLAIMER =
  "Simplified model: heating and cooling through the walls, windows, roof, foundation and air leaks only, with no sun or internal gains, which cause most of a real house's cooling load. Heating and cooling degree-days are real 1991–2020 climate normals (sources in the project's spec); insulation values, air leakage, system efficiencies and costs are illustrative, not measured data.";
/** The note under the game for this level: cooling levels state the cooling simplification. */
export const disclaimerFor = (level: Level): string => (level.cdd ? COOLING_DISCLAIMER : DISCLAIMER);

export const GLOSSARY: readonly string[] = Object.freeze([
  "R-value: resistance to heat flow through insulation; higher insulates better.",
  "U-value: heat flow through a surface, in Btu per hour per square foot per °F; lower is better.",
  "ACH: air changes per hour, how often the house's air leaks out and is replaced.",
  "MMBtu: one million British thermal units, a unit of heat energy.",
  "Heating degree-days: how much colder than 65 °F it is, and for how long, over a year.",
]);

// ---- Predict the next upgrade (LH-15)

/** Heat-loss saving of one step up on each path that is not already at its best option. */
export function nextStepSavings(d: Design, level: Level): Partial<Record<PathKey, number>> {
  const now = levelLoss(d, level);
  const out: Partial<Record<PathKey, number>> = {};
  for (const p of pathsOf(level)) {
    const { key, opts } = PATH[p];
    const next = opts[opts.findIndex((o) => o.id === d[key]) + 1];
    if (next) out[p] = Math.round((now[p]! - levelLoss({ ...d, [key]: next.id }, level)[p]!) * 10) / 10;
  }
  return out;
}

export const NEXT_STEP_QUESTION = "Predict before your next upgrade: one step up on which path shrinks its heat loss most?";
/** On cooling levels the path numbers include heat coming in, so the question names both seasons. */
export const nextStepQuestion = (level: Level): string =>
  level.cdd ? "Predict before your next upgrade: one step up on which path shrinks its heating and cooling load most?" : NEXT_STEP_QUESTION;

/** The two intro sentences for a level: what to bring under the target, and where the heat goes. */
export function introLines(level: Level): [string, string] {
  const what = level.system ? "electricity use" : level.cdd ? "heating and cooling load" : "heating load";
  const where = listWords(pathsOf(level).map((p) => PATH[p].name));
  const moves = level.cdd ? "Heat moves in and out through" : "Heat escapes through";
  return [`Bring the house's yearly ${what} under the target without going over budget.`, `${moves} ${where}: look at where it goes before you spend.`];
}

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
  const others = entries.filter(([k]) => k !== best).map(([k, v]) => `${PATH[k].name} ${mmbtu(v)}`);
  const detail = `${mmbtu(saving)} MMBtu/yr${others.length ? ` (${others.join(", ")})` : ""}.`;
  if (guess === best) return `Right: one step up on ${PATH[best].name} saves the most: ${detail}`;
  if (guess !== null && !entries.some(([k]) => k === guess)) {
    const at = PATH[guess].plural ? "are already at their" : "is already at its";
    return `Not quite: ${PATH[guess].name} ${at} best option. One step up on ${PATH[best].name} saves the most: ${detail}`;
  }
  return `Not quite: one step up on ${PATH[best].name} saves the most: ${detail}`;
}

/** Where the climate data is cited (LH-16). */
export const DATA_SOURCES_URL = "https://github.com/anchapin/energy-learning-games/blob/main/specs/leaky-house.md#levels";

// ---- House view (LH-17)

/** Arrow length per path as a fraction of the existing house's largest path on this level (0..1). */
export function arrowFractions(loss: HeatLoss, level: Level): Partial<Record<PathKey, number>> {
  const start = levelLoss(startDesign(level), level);
  const max = Math.max(...pathsOf(level).map((p) => start[p]!));
  return Object.fromEntries(pathsOf(level).map((p) => [p, loss[p]! / max]));
}

/** Bar segment per path, in the unit of the level's target: electricity split by load on the heat-pump level. */
export function barValues(r: Result, level: Level): Partial<Record<PathKey, number>> {
  const scale = r.energy === undefined ? 1 : r.energy / r.loss.total;
  return Object.fromEntries(pathsOf(level).map((p) => [p, r.loss[p]! * scale]));
}
/** Bar length that fits the existing house on this level, so the target line stays put. */
export const barMax = (level: Level): number => metricOf(evaluate(startDesign(level), level));

export const houseViewLabel = (loss: HeatLoss, level?: Level): string =>
  `House view: ${level?.cdd ? "heat-flow arrows (heating and cooling)" : "heat-loss arrows"}. ${pathsIn(loss).map((p, i) => `${i ? PATH[p].title.toLowerCase() : PATH[p].title} ${mmbtu(loss[p]!)}`).join(", ")} MMBtu/yr.`;

// ---- Money and carbon (LH-22, #21). Prices and emission rates: cited EIA 2024 data, equal to
// data/eia-2024-prices-emissions.json (a unit test keeps them in step).

export const PRICES = deepFreeze({
  gas_co2_lb_per_mmbtu: 116.65,
  gas_co2_lb_per_mcf: 120.85,
  states: [
    { station: "USW00013874", state: "GA", electricity_cents_per_kwh: 14.08, gas_dollars_per_mcf: 18.19, electricity_co2_lb_per_mwh: 672 },
    { station: "USW00024233", state: "WA", electricity_cents_per_kwh: 11.9, gas_dollars_per_mcf: 12.72, electricity_co2_lb_per_mwh: 249 },
    { station: "USW00003017", state: "CO", electricity_cents_per_kwh: 14.92, gas_dollars_per_mcf: 10.58, electricity_co2_lb_per_mwh: 958 },
    { station: "USW00014922", state: "MN", electricity_cents_per_kwh: 15.45, gas_dollars_per_mcf: 10.65, electricity_co2_lb_per_mwh: 766 },
    { station: "USW00026411", state: "AK", electricity_cents_per_kwh: 24.82, gas_dollars_per_mcf: 11.73, electricity_co2_lb_per_mwh: 1196 },
  ],
});
const prices = PRICES;

const FURNACE_EFFICIENCY = 0.8; // illustrative
const OLD_AC_COP = SYSTEMS[0].copCool; // illustrative, as in the System table
const BTU_PER_KWH = 3412;
const MMBTU_PER_MCF = prices.gas_co2_lb_per_mcf / prices.gas_co2_lb_per_mmbtu; // 1.036, from the same EIA table
const KG_PER_LB = 0.45359237;
const YEARS = 20;

export type Money = { bill: number; co2: number; cost: number; saving: number; payback: number | null; lifetime: number };

function billAndCo2(d: Design, level: Level): { bill: number; co2: number } {
  const state = prices.states.find((x) => x.station === level.station);
  if (!state) throw new Error(`No price data for station ${level.station}`);
  const r = evaluate(d, level);
  const heating = r.loss.heating ?? r.loss.total;
  const gas = r.energy === undefined ? heating / FURNACE_EFFICIENCY : 0; // million Btu of gas
  const electricMMBtu = r.energy ?? (r.loss.cooling ?? 0) / OLD_AC_COP;
  const kwh = (electricMMBtu * 1e6) / BTU_PER_KWH;
  const bill = Math.round((gas / MMBTU_PER_MCF) * state.gas_dollars_per_mcf + (kwh * state.electricity_cents_per_kwh) / 100);
  const lb = gas * prices.gas_co2_lb_per_mmbtu + (kwh / 1000) * state.electricity_co2_lb_per_mwh;
  return { bill, co2: round1((lb * KG_PER_LB) / 1000) };
}

/** Yearly bill and CO₂, upgrade cost, saving against the existing house, simple payback and 20-year cost. */
export function money(d: Design, level: Level): Money {
  const { bill, co2 } = billAndCo2(d, level);
  const cost = evaluate(d, level).cost;
  const saving = billAndCo2(startDesign(level), level).bill - bill;
  return { bill, co2, cost, saving, payback: cost > 0 && saving > 0 ? round1(cost / saving) : null, lifetime: cost + YEARS * bill };
}

const designWords = (d: Design, level: Level) =>
  listWords([
    ...pathsOf(level).map((p, i) => `${i ? lower(optionOf(p, d).label) : optionOf(p, d).label} ${PATH[p].noun}`),
    ...(level.system ? [lower(systemOf(d).label)] : []),
  ]);

export const MONEY_NOTE =
  "Bills use 2024 state-average residential prices. CO₂ uses a combustion factor for gas and the state's 2024 power-plant rate for electricity. The gas furnace (80% efficient) and old AC efficiencies are illustrative; the 20-year cost holds prices at 2024 levels with no discounting.";
/** Where the price and emission data is cited (LH-22). */
export const MONEY_SOURCES_URL = "https://github.com/anchapin/energy-learning-games/blob/main/specs/leaky-house.md#money-and-carbon-21";

export function moneyLines(d: Design, level: Level): string[] {
  const m = money(d, level);
  const start = money(startDesign(level), level);
  const lines = [
    `Yearly energy bill: ${usd(m.bill)} (existing house ${usd(start.bill)}).`,
    `Yearly CO₂: ${m.co2.toFixed(1)} metric tons (existing house ${start.co2.toFixed(1)}).`,
    m.cost === 0 ? "No upgrades yet." : `Upgrades: ${usd(m.cost)}, saving ${usd(m.saving)} a year: simple payback ${m.payback!.toFixed(1)} years.`,
    `${YEARS}-year cost (upgrades plus ${YEARS} years of bills at 2024 prices): ${usd(m.lifetime)}.`,
  ];
  if (evaluate(d, level).outcome !== "win") return lines;
  const best = winningDesigns(level).reduce((a, b) => (money(b, level).lifetime < money(a, level).lifetime ? b : a));
  const par = parDesign(level);
  const same = pathsOf(level).every((p) => best[PATH[p].key] === par[PATH[p].key]) && best.system === par.system;
  const b = money(best, level);
  lines.push(
    same
      ? `Par is also the cheapest winning design over ${YEARS} years.`
      : `Cheapest winning design over ${YEARS} years: ${designWords(best, level)}, ${usd(b.cost)} upfront and ${usd(b.lifetime)} over ${YEARS} years.`,
  );
  return lines;
}

