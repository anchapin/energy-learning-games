// Peak Shaver (#26, specs/peak-shaver.md): load shifting under time-of-use energy prices and two demand charges. Pure; shared by both builds.
import { T } from "./strings";

// All illustrative (spec "Data").
const DAYS = 22;
const BASE = [8, 8, 8, 8, 8, 9, 12, 20, 26, 28, 30, 31, 31, 32, 32, 31, 29, 25, 16, 13, 12, 11, 10, 9];
const PRICE = BASE.map((_, h) => (h < 7 || h >= 21 ? 0.1 : h >= 16 ? 0.3 : 0.15));
const ON = [16, 17, 18, 19, 20];
const D_ON = 15;
const D_ALL = 5;
const VANS = 2;
const VAN_KWH = 60;
const LEAVE = 7;
const PROC_KW = 15;
const PROC_H = 3;
const B_KWH = 40;
const B_KW = 20;
const RT = 0.9;
const CHARGE_H = [0, 1, 2, 3, 4, 5, 6];

export const STARTS = [18, 21, 0] as const;
export const RATES = [7.2, 19.2] as const;
export const PROCESSES = [10, 17, 22, 5] as const;
export const BATTERIES = ["none", "clock", "shave"] as const;
export type Plan = { readonly start: number; readonly rate: number; readonly process: number; readonly battery: (typeof BATTERIES)[number] };
export const START: Plan = Object.freeze({ start: 18, rate: 19.2, process: 17, battery: "none" });

/** Each van's hourly kW from `start` until full; null when not full by 07:00. */
function vans(start: number, rate: number): number[] | null {
  const p = new Array<number>(24).fill(0);
  const window = (LEAVE - start + 24) % 24;
  let left = VAN_KWH;
  for (let k = 0; left > 1e-9; k++) {
    if (k >= window) return null;
    const e = Math.min(rate, left);
    p[(start + k) % 24]! += e * VANS;
    left -= e;
  }
  return p;
}

function battery(load: number[], mode: Plan["battery"]): number[] {
  const g = [...load];
  if (mode === "none") return g;
  const before = ON.reduce((s, h) => s + g[h]!, 0);
  if (mode === "clock") {
    let soc = B_KWH;
    for (const h of ON) {
      const d = Math.min(B_KW, soc, g[h]!);
      g[h]! -= d;
      soc -= d;
    }
  } else shave(g);
  const used = before - ON.reduce((s, h) => s + g[h]!, 0);
  for (const h of CHARGE_H) g[h]! += used / RT / CHARGE_H.length; // refill only what was used, evenly overnight
  return g;
}

function shave(g: number[]): void {
  // shave: the lowest level L with the energy above L within the battery and every hour's cut within its power
  let lo = 0;
  let hi = Math.max(...ON.map((h) => g[h]!));
  for (let k = 0; k < 60; k++) {
    const L = (lo + hi) / 2;
    const need = ON.reduce((s, h) => s + Math.max(0, g[h]! - L), 0);
    if (need <= B_KWH && ON.every((h) => g[h]! - L <= B_KW)) hi = L;
    else lo = L;
  }
  for (const h of ON) g[h] = Math.min(g[h]!, hi);
}

export type Result = { grid: number[]; energy: number; onKw: number; onAt: number; onCharge: number; facKw: number; facAt: number; facCharge: number; bill: number };
const tenth = (x: number) => Math.round(x * 10) / 10;
const cache = new Map<string, Result | null>();
export function evaluate(p: Plan): Result | null {
  const key = `${p.start}/${p.rate}/${p.process}/${p.battery}`;
  if (cache.has(key)) return cache.get(key)!;
  const v = vans(p.start, p.rate);
  let r: Result | null = null;
  if (v) {
    const load = BASE.map((b, h) => b + v[h]! + ((h - p.process + 24) % 24 < PROC_H ? PROC_KW : 0));
    const grid = battery(load, p.battery);
    const energy = Math.round(DAYS * grid.reduce((s, kw, h) => s + kw * PRICE[h]!, 0));
    const highest = (hours: number[]) => hours.reduce((a, h) => (grid[h]! > grid[a]! + 1e-9 ? h : a));
    const onAt = highest(ON);
    const facAt = highest(BASE.map((_, h) => h));
    const onCharge = Math.round(D_ON * grid[onAt]!);
    const facCharge = Math.round(D_ALL * grid[facAt]!);
    r = { grid, energy, onKw: tenth(grid[onAt]!), onAt, onCharge, facKw: tenth(grid[facAt]!), facAt, facCharge, bill: energy + onCharge + facCharge };
  }
  cache.set(key, r);
  return r;
}
export const ALL_PLANS: readonly Plan[] = STARTS.flatMap((start) =>
  RATES.flatMap((rate) => PROCESSES.flatMap((process) => BATTERIES.map((battery) => ({ start, rate, process, battery })))),
);
export function bestPlan(): Plan {
  return ALL_PLANS.filter((p) => evaluate(p)).reduce((a, b) => (evaluate(b)!.bill < evaluate(a)!.bill ? b : a));
}
export const isBest = (p: Plan) => evaluate(p)?.bill === evaluate(bestPlan())!.bill;

const usd = (n: number) => `$${n.toLocaleString("en-US")}`;
export const clock = (h: number) => `${String(h).padStart(2, "0")}:00`;
export const START_OPTIONS = STARTS.map(clock);
export const RATE_OPTIONS = RATES.map((r) => T.rateOption(r.toFixed(1)));
export const PROCESS_OPTIONS = PROCESSES.map(clock);
export const BATTERY_OPTIONS = [...T.battery];
export function statusText(p: Plan): string {
  const r = evaluate(p);
  if (!r) return T.notFull;
  const s = T.status(usd(r.energy), usd(r.onCharge), r.onKw.toFixed(1), clock(r.onAt), usd(r.facCharge), r.facKw.toFixed(1), clock(r.facAt), usd(r.bill));
  return `${s} ${isBest(p) ? T.found : T.notYet}`;
}
export function hourlyText(p: Plan): string {
  const r = evaluate(p);
  return r ? T.hourly(r.grid.map((kw, h) => `${clock(h)} ${tenth(kw).toFixed(1)}`).join(" · ")) : "";
}
export const lessonText = (p: Plan) => (isBest(p) ? T.lesson : "");
export const INTRO = T.intro;
export const DISCLAIMER = T.disclaimer;
