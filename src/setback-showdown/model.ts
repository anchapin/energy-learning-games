// Setback Showdown (#29, specs/setback-showdown.md): night setback and recovery, furnace against heat pump. Pure; shared by both builds.
import january from "../../data/noaa-msp-january-hourly-normals.json";
import prices from "../../data/eia-2024-prices-emissions.json";
import { capacityAt, copAt } from "../balance-point/model";
import { T } from "./strings";

// Illustrative (spec "Data").
const UA = 350; // Btu/h per °F
const C = 10000; // Btu per °F
const HP_SIZE = 36000;
const STRIP_KW = 10;
const FURNACE = 60000;
const AFUE = 0.95;
const COMFORT = 68;
const WAKE = 6;
const SLEEP = 22;
const STAGE = 2; // strips latch on when the house is this far below the setpoint, and stay on until it reaches it
const DT = 0.1; // hours per step
const STEPS = 10;
const MN = prices.states.find((s) => s.state === "MN")!;
const MMBTU_PER_MCF = prices.gas_co2_lb_per_mcf / prices.gas_co2_lb_per_mmbtu;
const TOUT: readonly number[] = january.january_f;

export const EQUIPS = ["furnace", "heatpump"] as const;
export const SETBACKS = [0, 4, 8, 12] as const;
export const RECOVERIES = [3, 4, 5, 6] as const;
export const STYLES = ["jump", "ramp"] as const;
export type Plan = { readonly equip: (typeof EQUIPS)[number]; readonly setback: number; readonly recovery: number; readonly style: (typeof STYLES)[number] };
export const START: Plan = Object.freeze({ equip: "furnace", setback: 0, recovery: 6, style: "jump" });

function setpoint(h: number, p: Plan): number {
  if (p.setback === 0) return COMFORT;
  if (SLEEP <= h || h < p.recovery) return COMFORT - p.setback;
  if (p.style === "jump") return COMFORT;
  return Math.min(COMFORT, COMFORT - p.setback + 2.0 * (h - p.recovery));
}

/** bill is rounded for display; exact is what the $2 tolerance compares. hpCop is heat-pump heat delivered per kWh it used. */
export type Result = { bill: number; exact: number; coldSteps: number; stripSteps: number; hpCop: number };
const cache = new Map<string, Result>();
export function evaluate(p: Plan): Result {
  const key = p.setback === 0 ? `${p.equip}/none` : `${p.equip}/${p.setback}/${p.recovery}/${p.style}`;
  let r = cache.get(key);
  if (r) return r;
  const hp = p.equip === "heatpump";
  let T = COMFORT;
  let latched = false;
  let heat = 0;
  let used = 0; // kWh, or MMBtu of gas
  let strips = 0;
  let cold = 0;
  let stripSteps = 0;
  for (let pass = 0; pass < 2; pass++) {
    // the first January sets a realistic starting state; the second is scored
    used = strips = cold = stripSteps = heat = 0;
    TOUT.forEach((tout, i) => {
      const hod = i % 24;
      const cap = hp ? capacityAt(HP_SIZE, tout) : FURNACE;
      for (let k = 0; k < STEPS; k++) {
        const h = hod + k * DT;
        const S = setpoint(h, p);
        const need = UA * (T - tout) + (C * (S - T)) / DT;
        const q = Math.min(Math.max(need, 0), cap);
        if (S - T > STAGE) latched = true;
        const strip = hp && latched ? Math.min(Math.max(need - q, 0), STRIP_KW * 3412) : 0;
        T += (DT * (q + strip - UA * (T - tout))) / C;
        if (T >= S - 1e-9) latched = false; // released once the house reaches this step's setpoint
        used += hp ? (q * DT) / 3412 / copAt(tout, q / cap) : (q * DT) / AFUE / 1e6;
        heat += q * DT;
        strips += (strip * DT) / 3412;
        if (strip > 0) stripSteps++;
        if (WAKE <= h && h < SLEEP && T < COMFORT - 1 - 1e-9) cold++;
      }
    });
  }
  const exact = hp ? ((used + strips) * MN.electricity_cents_per_kwh) / 100 : (used / MMBTU_PER_MCF) * MN.gas_dollars_per_mcf;
  r = { bill: Math.round(exact), exact, coldSteps: cold, stripSteps, hpCop: hp ? heat / 3412 / used : 0 };
  cache.set(key, r);
  return r;
}

export const ALL_PLANS: readonly Plan[] = EQUIPS.flatMap((equip) =>
  SETBACKS.flatMap((setback) => RECOVERIES.flatMap((recovery) => STYLES.map((style) => ({ equip, setback, recovery, style })))),
);
/** Bills within this of the lowest count as best: the model is not precise to $2 a month. */
export const TOLERANCE = 2;
const lowest = (equip: Plan["equip"]) => Math.min(...ALL_PLANS.filter((p) => p.equip === equip && evaluate(p).coldSteps === 0).map((p) => evaluate(p).exact));
export const isBest = (p: Plan) => evaluate(p).coldSteps === 0 && evaluate(p).exact <= lowest(p.equip) + TOLERANCE;

const usd = (n: number) => `$${n.toLocaleString("en-US")}`;
const hours = (steps: number) => (steps / STEPS).toFixed(1);
export const SETBACK_OPTIONS = SETBACKS.map(T.setback);
export const RECOVERY_OPTIONS = RECOVERIES.map((h) => `0${h}:00`);
export const EQUIP_OPTIONS = [...T.equip];
export const STYLE_OPTIONS = [...T.style];
export function statusText(p: Plan): string {
  const r = evaluate(p);
  const d = r.bill - evaluate({ ...p, setback: 0 }).bill;
  const vs = d < 0 ? T.less(usd(-d)) : d > 0 ? T.more(usd(d)) : T.same;
  const s = p.equip === "furnace" ? T.statusGas(usd(r.bill), vs, hours(r.coldSteps)) : T.statusHp(usd(r.bill), vs, hours(r.coldSteps), hours(r.stripSteps));
  return `${s} ${isBest(p) ? T.found : T.notYet}`;
}
export const lessonText = (p: Plan) => (isBest(p) ? (p.equip === "furnace" ? T.lessonGas : T.lessonHp) : "");
export const INTRO = T.intro;
export const DISCLAIMER = T.disclaimer;
