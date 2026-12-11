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
