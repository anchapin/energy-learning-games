// Portfolio Standard (#24, specs/portfolio-standard.md): five buildings, three periods, tightening targets. Pure; shared by both builds.
import { T } from "./strings";

// 2024 commercial prices, copied from data/eia-2024-prices-emissions.json "commercial" (a unit test keeps them in step).
export const COMMERCIAL = Object.freeze([
  { state: "GA", electricity_cents_per_kwh: 10.87, gas_dollars_per_mcf: 9.33 },
  { state: "WA", electricity_cents_per_kwh: 9.99, gas_dollars_per_mcf: 10.37 },
  { state: "CO", electricity_cents_per_kwh: 11.71, gas_dollars_per_mcf: 8.66 },
  { state: "MN", electricity_cents_per_kwh: 12.35, gas_dollars_per_mcf: 8.46 },
  { state: "AK", electricity_cents_per_kwh: 21.57, gas_dollars_per_mcf: 10.79 },
] as const);
const BTU_PER_KWH = 3412;
const MMBTU_PER_MCF = 120.85 / 116.65; // same EIA coefficients as Leaky House

// Illustrative (spec "Data"): state, floor area ft², site EUI kBtu/ft², electric share, tune-up $, deep retrofit $.
export const BUILDINGS = Object.freeze([
  { state: "GA", area: 50_000, eui: 80, electric: 0.8, tune: 50_000, deep: 1_250_000 },
  { state: "WA", area: 40_000, eui: 60, electric: 0.5, tune: 40_000, deep: 1_200_000 },
  { state: "CO", area: 60_000, eui: 110, electric: 0.5, tune: 60_000, deep: 2_100_000 },
  { state: "MN", area: 30_000, eui: 95, electric: 0.4, tune: 30_000, deep: 750_000 },
  { state: "AK", area: 20_000, eui: 150, electric: 0.4, tune: 20_000, deep: 600_000 },
] as const);
export const RULES = Object.freeze({
  periods: [[1, 3], [4, 6], [7, 10]] as const,
  targets: [0.9, 0.8, 0.65] as const, // share of each building's starting EUI
  fine: 0.4, // $ a year per kBtu over target (set high on purpose: the standard is invented)
  budget: 2_000_000, // per period, carries over
  cut: [0, 0.15, 0.4] as const, // EUI cut at none, tune-up, deep retrofit
});
export type Level = 0 | 1 | 2;
type B = (typeof BUILDINGS)[number];
const N = BUILDINGS.length;
const usd = (n: number) => `$${n.toLocaleString("en-US")}`;
const years = (p: number) => RULES.periods[p]![1] - RULES.periods[p]![0] + 1;

export const euiOf = (b: B, lvl: Level) => b.eui * (1 - RULES.cut[lvl]);
export const targetOf = (b: B, p: number) => b.eui * RULES.targets[p]!;
export function billOf(b: B, lvl: Level): number {
  const price = COMMERCIAL.find((c) => c.state === b.state)!;
  const kbtu = b.area * b.eui * (1 - RULES.cut[lvl]);
  const kwh = (kbtu * b.electric * 1000) / BTU_PER_KWH;
  const mcf = (kbtu * (1 - b.electric)) / 1000 / MMBTU_PER_MCF;
  return Math.round((kwh * price.electricity_cents_per_kwh) / 100 + mcf * price.gas_dollars_per_mcf);
}
export const fineOf = (b: B, lvl: Level, p: number): number => Math.round(Math.max(0, b.area * (b.eui * (1 - RULES.cut[lvl]) - b.eui * RULES.targets[p]!)) * RULES.fine);
const stepCost = (b: B, from: Level): number => (from === 0 ? b.tune : b.deep);

export type PortfolioState = {
  readonly period: number; // 1..3, then 4 once finished
  readonly levels: readonly Level[];
  readonly bank: number;
  readonly periodStart: { readonly levels: readonly Level[]; readonly bank: number };
  readonly finished: readonly { readonly levels: readonly Level[]; readonly spent: number }[];
};
const NONE: readonly Level[] = Object.freeze(BUILDINGS.map(() => 0 as Level));
export const START: PortfolioState = Object.freeze({ period: 1, levels: NONE, bank: RULES.budget, periodStart: { levels: NONE, bank: RULES.budget }, finished: [] });
export const isDone = (s: PortfolioState) => s.period > RULES.periods.length;

/** The next step for building i, or null at deep retrofit or once finished. */
export const nextStep = (s: PortfolioState, i: number): { to: Level; cost: number; label: string } | null => {
  const lvl = s.levels[i]!;
  if (isDone(s) || lvl === 2) return null;
  const cost = stepCost(BUILDINGS[i]!, lvl);
  return { to: (lvl + 1) as Level, cost, label: T.step(T.buildings[i]!, T.levels[lvl + 1]!, usd(cost)) };
};
/** Every step as a fixed button, in display order: each building's tune-up, then its deep retrofit. */
export const ALL_STEPS = BUILDINGS.flatMap((b, i) =>
  ([1, 2] as const).map((to) => ({ building: i, to, label: T.step(T.buildings[i]!, T.levels[to]!, usd(stepCost(b, (to - 1) as Level))) })),
);
export const isNext = (s: PortfolioState, building: number, to: Level) => nextStep(s, building)?.to === to;
export const canBuy = (s: PortfolioState, i: number) => (nextStep(s, i)?.cost ?? Infinity) <= s.bank;
export function buy(s: PortfolioState, i: number): PortfolioState {
  const step = nextStep(s, i);
  if (!step || step.cost > s.bank) return s;
  return { ...s, levels: s.levels.map((l, j) => (j === i ? step.to : l)), bank: s.bank - step.cost };
}
export const restartPeriod = (s: PortfolioState): PortfolioState => (isDone(s) ? s : { ...s, levels: s.periodStart.levels, bank: s.periodStart.bank });
export function finishPeriod(s: PortfolioState): PortfolioState {
  if (isDone(s)) return s;
  const finished = [...s.finished, { levels: s.levels, spent: s.periodStart.bank - s.bank }];
  const period = s.period + 1;
  const bank = isDone({ ...s, period }) ? s.bank : s.bank + RULES.budget;
  return { period, levels: s.levels, bank, periodStart: { levels: s.levels, bank }, finished };
}

const yearlyBills = (levels: readonly Level[]) => BUILDINGS.reduce((sum, b, i) => sum + billOf(b, levels[i]!), 0);
const yearlyFines = (levels: readonly Level[], p: number) => BUILDINGS.reduce((sum, b, i) => sum + fineOf(b, levels[i]!, p), 0);
const capex = (from: Level, to: Level, b: B) => (from < 1 && to >= 1 ? b.tune : 0) + (from < 2 && to >= 2 ? b.deep : 0);

/** 10-year cost of a plan given as each period's levels: retrofits + bills + fines. */
export function tenYearCost(plan: readonly (readonly Level[])[]): number {
  return plan.reduce((sum, levels, p) => {
    const prev = p ? plan[p - 1]! : NONE;
    const spent = BUILDINGS.reduce((c, b, i) => c + capex(prev[i]!, levels[i]!, b), 0);
    return sum + spent + years(p) * (yearlyBills(levels) + yearlyFines(levels, p));
  }, 0);
}

/** Every plan the budget allows, as each period's levels. Per building there are 10 non-decreasing level sequences. */
export function allPlans(): Level[][][] {
  const seqs: Level[][] = [];
  for (const a of [0, 1, 2] as Level[]) for (const b of [0, 1, 2] as Level[]) for (const c of [0, 1, 2] as Level[]) if (a <= b && b <= c) seqs.push([a, b, c]);
  const out: Level[][][] = [];
  const pick = (i: number, chosen: Level[][]) => {
    if (i === N) {
      const plan = [0, 1, 2].map((p) => chosen.map((seq) => seq[p]!));
      let bank = 0;
      for (let p = 0; p < 3; p++) {
        bank += RULES.budget - BUILDINGS.reduce((c, b, j) => c + capex(p ? plan[p - 1]![j]! : 0, plan[p]![j]!, b), 0);
        if (bank < 0) return;
      }
      out.push(plan);
      return;
    }
    for (const seq of seqs) pick(i + 1, [...chosen, seq]);
  };
  pick(0, []);
  return out;
}
let best: { plan: Level[][]; total: number } | undefined;
export function bestPlan(): { plan: Level[][]; total: number } {
  best ??= allPlans()
    .map((plan) => ({ plan, total: tenYearCost(plan) }))
    .reduce((a, b) => (b.total < a.total ? b : a));
  return best;
}

const boughtWords = (from: readonly Level[], to: readonly Level[]): string => {
  const items = BUILDINGS.flatMap((_, i) => {
    const steps = ([1, 2] as Level[]).filter((l) => from[i]! < l && l <= to[i]!).map((l) => T.levels[l]!);
    return steps.length ? [T.bought(T.buildings[i]!, steps.join(", "))] : [];
  });
  return items.length ? T.list(items) : T.noRetrofits;
};
const planOf = (s: PortfolioState) => s.finished.map((f) => f.levels);
const pctOf = (p: number) => Math.round(RULES.targets[p]! * 100);
const fmt = (x: number) => String(Math.round(x * 100) / 100);

export function statusText(s: PortfolioState): string {
  if (isDone(s)) return T.statusDone(usd(tenYearCost(planOf(s))), usd(bestPlan().total));
  const p = s.period - 1;
  const [from, to] = RULES.periods[p]!;
  return T.status(s.period, RULES.periods.length, from, to, usd(s.bank), pctOf(p), usd(yearlyBills(s.levels)), usd(yearlyFines(s.levels, p)));
}
export const buildingLines = (s: PortfolioState): string[] => {
  const p = Math.min(s.period, RULES.periods.length) - 1;
  return BUILDINGS.map((b, i) => T.buildingLine(T.buildings[i]!, T.levels[s.levels[i]!]!, fmt(euiOf(b, s.levels[i]!)), fmt(targetOf(b, p)), usd(fineOf(b, s.levels[i]!, p))));
};
export const periodLines = (s: PortfolioState): string[] =>
  s.finished.map((f, p) => T.periodLine(p + 1, boughtWords(p ? s.finished[p - 1]!.levels : NONE, f.levels), usd(f.spent), usd(yearlyBills(f.levels)), usd(yearlyFines(f.levels, p))));
export function resultLines(s: PortfolioState): string[] {
  if (!isDone(s)) return [];
  const b = bestPlan();
  const periods = b.plan.map((levels, p) => T.bestPeriod(p + 1, boughtWords(p ? b.plan[p - 1]! : NONE, levels)));
  return [tenYearCost(planOf(s)) === b.total ? T.foundBest : T.bestPlan(periods), T.lesson];
}
export const INTRO = T.intro;
export const DISCLAIMER = T.disclaimer;
