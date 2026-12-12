// Balance Point (#25, specs/balance-point.md): heat pump size and backup for a Minneapolis house. Pure; shared by both builds.
import { PRICES } from "../leaky-house/model";
import { HOURS_IN_PERIOD, TENTHS_C, YEARS_OBSERVED } from "./bins";
import { T } from "./strings";

// Illustrative (spec "Data").
export const UA = 500; // Btu/h per °F below 65 °F
const BASE = 65;
const YEARS = 15;
export const SIZES = [24000, 30000, 36000, 42000, 48000] as const; // Btu/h rated at 47 °F
export const BACKUPS = [0, 5, 10, 15] as const; // kW of resistance heat
const CAP_PTS: readonly (readonly [number, number])[] = [[-25, 0.5], [-13, 0.6], [5, 0.75], [47, 1.0], [65, 1.0]];
const COP_PTS: readonly (readonly [number, number])[] = [[-25, 1.3], [-13, 1.6], [5, 2.0], [17, 2.4], [47, 3.6], [65, 4.0]];
const TURNDOWN = 0.3;
const GAIN = 0.15; // COP gain at minimum speed over full output
const CD = 0.25; // part-load degradation when the unit cycles below its minimum output
/** Every observed hour as (°F, hours in 25 years). */
const HOURS = TENTHS_C.map(([c, n]) => [((c / 10) * 9) / 5 + 32, n] as const);
const SCALE = HOURS_IN_PERIOD / HOURS.reduce((s, [, n]) => s + n, 0); // fills the few missing hours pro rata
const BTU_PER_KWH = 3412;
const PRICE = PRICES.states.find((s) => s.state === "MN")!.electricity_cents_per_kwh; // 2024 residential, cited in the data file
export const TABLE_TEMPS = [-20, -5, 5, 15, 25, 35, 47] as const;

export const sizeCost = (size: number) => 6000 + Math.round((size / 12000) * 2500);
export const backupCost = (kw: number) => (kw === 0 ? 0 : 500 + 100 * kw);
const usd = (n: number) => `$${n.toLocaleString("en-US")}`;
const num = (n: number) => n.toLocaleString("en-US");

function interp(pts: readonly (readonly [number, number])[], t: number): number {
  if (t <= pts[0]![0]) return pts[0]![1];
  for (let k = 0; k + 1 < pts.length; k++) {
    const [t0, v0] = pts[k]!;
    const [t1, v1] = pts[k + 1]!;
    if (t <= t1) return v0 + ((v1 - v0) * (t - t0)) / (t1 - t0);
  }
  return pts.at(-1)![1];
}
export const loadAt = (t: number) => Math.max(0, UA * (BASE - t));
export const capacityAt = (size: number, t: number) => size * interp(CAP_PTS, t);
/** COP at temperature t running at fraction x of full output (Setback Showdown reuses it). */
export function copAt(t: number, x: number): number {
  const cop = interp(COP_PTS, t);
  return cop * (x >= TURNDOWN ? 1 + (GAIN * (1 - x)) / (1 - TURNDOWN) : (1 + GAIN) * (1 - CD * (1 - x / TURNDOWN)));
}

/** One hour at temperature t: kWh used and heat not delivered (Btu). */
function hour(t: number, size: number, kw: number): [number, number] {
  const load = loadAt(t);
  if (load === 0) return [0, 0];
  const cap = capacityAt(size, t);
  const hp = Math.min(load, cap);
  let kwh = hp / BTU_PER_KWH / copAt(t, hp / cap);
  const rest = load - hp;
  const strip = Math.min(rest, kw * BTU_PER_KWH);
  kwh += strip / BTU_PER_KWH;
  return [kwh, rest - strip];
}

export function balancePoint(size: number): number {
  let lo = -40;
  let hi = 65;
  for (let k = 0; k < 60; k++) {
    const mid = (lo + hi) / 2;
    if (capacityAt(size, mid) >= loadAt(mid)) hi = mid;
    else lo = mid;
  }
  return hi;
}

export type Design = { readonly size: number; readonly kw: number };
export type Result = { kwh: number; bill: number; cold: number; total: number; bp: number };
const cache = new Map<string, Result>();
export function evaluate({ size, kw }: Design): Result {
  const key = `${size}/${kw}`;
  let r = cache.get(key);
  if (!r) {
    let kwh = 0;
    let cold = 0;
    for (const [t, n] of HOURS) {
      const [k, unmet] = hour(t, size, kw);
      kwh += k * n;
      if (unmet > 1e-9) cold += n;
    }
    kwh *= SCALE / YEARS_OBSERVED; // average year
    const bill = Math.round((kwh * PRICE) / 100);
    r = { kwh: Math.round(kwh), bill, cold, total: sizeCost(size) + backupCost(kw) + YEARS * bill, bp: Math.round(balancePoint(size) * 10) / 10 };
    cache.set(key, r);
  }
  return r;
}
export const ALL_DESIGNS: readonly Design[] = SIZES.flatMap((size) => BACKUPS.map((kw) => ({ size, kw })));
export function bestDesign(): Design {
  return ALL_DESIGNS.filter((d) => evaluate(d).cold === 0).reduce((a, b) => (evaluate(b).total < evaluate(a).total ? b : a));
}
/** Designs within this of the cheapest count as co-best: the model is not precise to the last $100 over 15 years. */
export const TOLERANCE = 100;
export const isBest = (d: Design) => evaluate(d).cold === 0 && evaluate(d).total <= evaluate(bestDesign()).total + TOLERANCE;

export const START: Design = Object.freeze({ size: SIZES[0], kw: BACKUPS[0] });
export const SIZE_OPTIONS = SIZES.map((s) => T.sizeOption(num(s), usd(sizeCost(s))));
export const BACKUP_OPTIONS = BACKUPS.map((k) => T.backupOption(k, usd(backupCost(k))));
export function statusText(d: Design): string {
  const r = evaluate(d);
  const bp = r.bp.toFixed(1).replace("-", "−");
  return `${T.status(bp, num(r.cold), num(r.kwh), usd(r.bill), usd(r.total))} ${isBest(d) ? T.found : T.notYet}`;
}
export const tableLines = (d: Design): string[] =>
  TABLE_TEMPS.map((t) => {
    const load = loadAt(t);
    const cap = Math.round(capacityAt(d.size, t));
    const backup = d.kw * BTU_PER_KWH;
    return T.row(t, num(load), num(cap), num(backup), cap + backup < load);
  });
export const lessonText = (d: Design) => (isBest(d) ? T.lesson : "");
export const INTRO = T.intro;
export const DISCLAIMER = T.disclaimer;
