// Retrofit plan (#30, LH-23 in specs/leaky-house.md): the Denver house upgraded over three years. Pure; shared by both builds.
import { AIR_SEALING, levelById, money, startDesign, WALLS, WINDOWS, type Design } from "../leaky-house/model";
import { T as LH } from "../leaky-house/strings";
import { T } from "./strings";

export const PLAN = Object.freeze({ years: 3, perYear: 6000, horizon: 10 });
const LEVEL = levelById("denver");
const usd = (n: number) => `$${n.toLocaleString("en-US")}`;

type PathKey = "walls" | "windows" | "air";
const PATHS = [
  { path: "walls", key: "wall", opts: WALLS },
  { path: "windows", key: "window", opts: WINDOWS },
  { path: "air", key: "air", opts: AIR_SEALING },
] as const;
const optsOf = (path: PathKey) => PATHS.find((p) => p.path === path)!;

export type PlanState = {
  readonly year: number; // 1..3, then 4 once the plan is finished
  readonly design: Design;
  readonly bank: number; // money available now
  readonly yearStart: { readonly design: Design; readonly bank: number }; // for "Start this year over"
  readonly finished: readonly { readonly design: Design; readonly spent: number }[];
};
export const START_PLAN: PlanState = Object.freeze({
  year: 1,
  design: startDesign(LEVEL),
  bank: PLAN.perYear,
  yearStart: { design: startDesign(LEVEL), bank: PLAN.perYear },
  finished: [],
});
export const isDone = (s: PlanState): boolean => s.year > PLAN.years;
export const billOf = (d: Design): number => money(d, LEVEL).bill;

/** Every one-step upgrade, in display order: walls R-13, walls R-21, windows double, windows triple, air sealed, air tight. */
export type StepId = `${PathKey}:${string}`;
export const ALL_STEPS = PATHS.flatMap(({ path, opts }) =>
  opts.slice(1).map((o, i) => {
    const cost = o.cost - opts[i]!.cost;
    return { id: `${path}:${o.id}` as StepId, path, to: o.id, cost, label: T.step(LH.ui.groups[path], o.label, usd(cost)) };
  }),
);
const stepOf = (id: StepId) => ALL_STEPS.find((x) => x.id === id)!;

/** The step is the next one on its path, so its button shows. */
export const isNext = (s: PlanState, id: StepId): boolean => {
  const step = stepOf(id);
  const { key, opts } = optsOf(step.path);
  return !isDone(s) && opts[opts.findIndex((o) => o.id === s.design[key]) + 1]?.id === step.to;
};
export const canBuy = (s: PlanState, id: StepId): boolean => isNext(s, id) && stepOf(id).cost <= s.bank;

export function buy(s: PlanState, id: StepId): PlanState {
  if (!canBuy(s, id)) return s;
  const step = stepOf(id);
  return { ...s, design: { ...s.design, [optsOf(step.path).key]: step.to }, bank: s.bank - step.cost };
}
export const restartYear = (s: PlanState): PlanState => (isDone(s) ? s : { ...s, design: s.yearStart.design, bank: s.yearStart.bank });
export function finishYear(s: PlanState): PlanState {
  if (isDone(s)) return s;
  const finished = [...s.finished, { design: s.design, spent: s.yearStart.bank - s.bank }];
  const year = s.year + 1;
  const bank = year > PLAN.years ? s.bank : s.bank + PLAN.perYear;
  return { year, design: s.design, bank, yearStart: { design: s.design, bank }, finished };
}

/** Years 1–3 at each year's house, then the rest of the 10 years at the final house. */
export const tenYearBills = (designs: readonly Design[]): number =>
  designs.reduce((sum, d) => sum + billOf(d), 0) + billOf(designs.at(-1)!) * (PLAN.horizon - designs.length);

/** Every plan: the house after each of the three years. */
export function allPlans(): Design[][] {
  const level = (d: Design, i: number) => PATHS[i]!.opts.findIndex((o) => o.id === d[PATHS[i]!.key]);
  const out: Design[][] = [];
  const walk = (d: Design, carried: number, acc: Design[]) => {
    if (acc.length === PLAN.years) {
      out.push(acc);
      return;
    }
    const bank = carried + PLAN.perYear;
    const choices = PATHS.reduce<number[][]>((all, _, i) => all.flatMap((c) => [0, 1, 2].filter((l) => l >= level(d, i)).map((l) => [...c, l])), [[]]);
    for (const c of choices) {
      const next = Object.fromEntries(PATHS.map(({ key, opts }, i) => [key, opts[c[i]!]!.id])) as unknown as Design;
      const cost = PATHS.reduce((sum, { opts }, i) => sum + opts[c[i]!]!.cost - opts[level(d, i)]!.cost, 0);
      if (cost <= bank) walk(next, bank - cost, [...acc, next]);
    }
  };
  walk(startDesign(LEVEL), 0, []);
  return out;
}
let best: { designs: Design[]; total: number } | undefined;
export function bestPlan(): { designs: Design[]; total: number } {
  best ??= allPlans()
    .map((p) => ({ designs: p, total: tenYearBills(p) }))
    .reduce((a, b) => (b.total < a.total ? b : a));
  return best;
}

const upgradeWords = (from: Design, to: Design): string => {
  const changed = PATHS.filter(({ key }) => from[key] !== to[key]).map(({ path, key, opts }) =>
    LH.optionPhrase(opts.find((o) => o.id === to[key])!.label, LH.paths[path].noun, false),
  );
  return changed.length ? LH.list(changed) : T.noUpgrades;
};
const planTotal = (s: PlanState) => tenYearBills(s.finished.map((f) => f.design));

export function statusText(s: PlanState): string {
  return isDone(s) ? T.statusDone(usd(planTotal(s)), usd(bestPlan().total)) : T.status(s.year, PLAN.years, usd(s.bank), usd(billOf(s.design)));
}
export const yearLines = (s: PlanState): string[] =>
  s.finished.map((f, i) => T.yearLine(i + 1, upgradeWords(i ? s.finished[i - 1]!.design : START_PLAN.design, f.design), usd(f.spent), usd(billOf(f.design))));
export function resultLines(s: PlanState): string[] {
  if (!isDone(s)) return [];
  const b = bestPlan();
  const bestYears = b.designs.map((d, i) => T.bestYear(i + 1, upgradeWords(i ? b.designs[i - 1]! : START_PLAN.design, d)));
  return [planTotal(s) === b.total ? T.foundBest : T.bestPlan(bestYears), T.lesson];
}
export const INTRO = T.intro;
export const DISCLAIMER = T.disclaimer;
