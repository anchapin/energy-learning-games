// Air Loop Builder (#28, specs/air-loop-builder.md): one air loop, three zones, three typical days. Pure; shared by both builds.
import days from "../../data/noaa-msp-typical-days-hourly-normals.json";
import prices from "../../data/eia-2024-prices-emissions.json";
import { T } from "./strings";

// Illustrative (spec "Data").
const K = 1.08; // Btu/h per cfm per °F
const RAT = 72;
const MIN_OA = 0.2;
const HIGH_LIMIT = 70; // dry-bulb economizer high limit for a cold, humid climate
const TDIS = 95; // reheat discharge limit, against stratification
const HEAT_MAX = 0.5; // a VAV box may open to half its maximum to heat (dual maximum)
const COP = 3.0;
const BOILER = 0.8;
const HOURS = [6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17] as const;
const DAYS: readonly (readonly number[])[] = [days.january_15_f, days.april_15_f, days.july_15_f];
const SOLAR_DAY = [1.0, 0.8, 0.55]; // low winter sun reaches deep into a south facade
export const ZONES = ["core", "south", "north"] as const;
type Zone = (typeof ZONES)[number];
const GAIN: Record<Zone, { internal: number; ua: number; solar: number }> = {
  core: { internal: 40000, ua: 0, solar: 0 },
  south: { internal: 12000, ua: 300, solar: 24000 },
  north: { internal: 10000, ua: 300, solar: 0 },
};
const MN = prices.commercial.find((s) => s.state === "MN")!;
const ELEC = MN.electricity_cents_per_kwh / 100;
const GAS = MN.gas_dollars_per_mcf / (prices.gas_co2_lb_per_mcf / prices.gas_co2_lb_per_mmbtu) / 1e6 / BOILER; // $ per Btu of heat

const shape = (h: number) => Math.max(0, 1 - Math.abs(h + 0.5 - 12.5) / 6);
/** Sensible cooling load (Btu/h, + is cooling) at 72°F, and the part that doesn't depend on zone temperature. */
function load(z: Zone, d: number, h: number): { q: number; free: number } {
  const g = GAIN[z];
  const free = g.internal + g.solar * SOLAR_DAY[d]! * shape(h);
  return { q: free + g.ua * (DAYS[d]![h]! - 72), free };
}
// Boxes sized for the July peak at 55°F supply, plus 10%.
export const VMAX: Record<Zone, number> = Object.fromEntries(ZONES.map((z) => [z, (1.1 * Math.max(...HOURS.map((h) => load(z, 2, h).q))) / (K * (72 - 55))])) as Record<Zone, number>;
const VD = ZONES.reduce((s, z) => s + VMAX[z], 0);
const FAN_KW = 1e-3 * VD; // 1 W per cfm at design

export const FANS = ["constant", "variable"] as const;
export const TERMINALS = ["cv-reheat", "vav-reheat", "vav-only"] as const;
export const SATS = ["55", "outdoor", "warmest"] as const;
export const OAS = ["minimum", "economizer"] as const;
export type Plan = { readonly fan: (typeof FANS)[number]; readonly terminals: (typeof TERMINALS)[number]; readonly sat: (typeof SATS)[number]; readonly oa: (typeof OAS)[number] };
export const START: Plan = Object.freeze({ fan: "constant", terminals: "cv-reheat", sat: "55", oa: "minimum" });

export type Hour = { sat: number; temps: Record<Zone, number>; discharge: Record<Zone, number>; flows: Record<Zone, number>; cool: number; heat: number; fanKw: number };
export function hour(p: Plan, d: number, h: number): Hour {
  const oat = DAYS[d]![h]!;
  const sat =
    p.sat === "55" ? 55 : p.sat === "outdoor" ? (oat >= 70 ? 55 : oat <= 50 ? 62 : 62 - (7 * (oat - 50)) / 20) : Math.min(62, Math.max(55, 72 - Math.max(...ZONES.map((z) => load(z, d, h).q / (K * VMAX[z])))));
  let v = 0;
  let reheat = 0;
  const temps = {} as Record<Zone, number>;
  const discharge = {} as Record<Zone, number>;
  const flows = {} as Record<Zone, number>;
  for (const z of ZONES) {
    const { q, free } = load(z, d, h);
    const vmin = 0.3 * VMAX[z];
    let flow = p.terminals === "cv-reheat" ? VMAX[z] : Math.min(VMAX[z], Math.max(vmin, q > 0 ? q / (K * (72 - sat)) : vmin));
    const ua = GAIN[z].ua;
    const balance = (supply: number) => (free + ua * oat + K * flow * supply) / (ua + K * flow); // zone temperature where gains meet the supply air
    let tdis = sat;
    if (K * flow * (72 - sat) > q + 1e-9 && p.terminals !== "vav-only") {
      // reheat: discharge up to 95°F; a VAV box then opens up to its heating maximum
      tdis = 72 - q / (K * flow);
      if (tdis > TDIS && p.terminals === "vav-reheat" && q < 0) {
        flow = Math.min(Math.max(flow, -q / (K * (TDIS - 72))), Math.max(vmin, HEAT_MAX * VMAX[z]));
        tdis = 72 - q / (K * flow);
      }
      // shortcut: on these three days the dual maximum always covers the load, so the 95°F cap never binds (a test fails if it does); add a capped-discharge heat balance then.
      temps[z] = 72;
      reheat += K * flow * (tdis - sat);
    } else temps[z] = Math.abs(K * flow * (72 - sat) - q) > 1e-9 ? balance(sat) : 72;
    discharge[z] = tdis;
    flows[z] = flow;
    v += flow;
  }
  const minOaf = Math.min(1, (MIN_OA * VD) / v); // a fixed outdoor-air flow: 20% of design
  const oaf = p.oa === "economizer" && oat < HIGH_LIMIT ? (oat >= sat ? 1 : Math.min(1, Math.max(minOaf, (RAT - sat) / (RAT - oat)))) : minOaf;
  const mat = oaf * oat + (1 - oaf) * RAT;
  const x = v / VD;
  const fanKw = FAN_KW * (p.terminals === "cv-reheat" ? 1 : p.fan === "constant" ? 0.55 + 0.45 * x : 0.1 + 0.9 * x ** 2.5);
  return { sat, temps, discharge, flows, cool: K * v * Math.max(0, mat - sat), heat: K * v * Math.max(0, sat - mat) + reheat, fanKw };
}

export type Result = { cost: number; cool: number; heat: number; fan: number; bad: number; worst: { zone: Zone; temp: number; day: number; hour: number } | null };
const cache = new Map<string, Result>();
export function evaluate(p: Plan): Result {
  const key = `${p.fan}/${p.terminals}/${p.sat}/${p.oa}`;
  let r = cache.get(key);
  if (r) return r;
  let cool = 0;
  let heat = 0;
  let fan = 0;
  let bad = 0;
  let worst: Result["worst"] = null;
  let worstBy = 0;
  DAYS.forEach((_, d) =>
    HOURS.forEach((h) => {
      const x = hour(p, d, h);
      cool += (x.cool / 3412 / COP) * ELEC;
      heat += x.heat * GAS;
      fan += x.fanKw * ELEC;
      for (const z of ZONES) {
        const t = x.temps[z];
        const off = t < 70 - 1e-9 ? 70 - t : t > 75 + 1e-9 ? t - 75 : 0;
        if (off > 0) bad++;
        if (off > worstBy + 1e-6) // ties (equal outdoor hours) keep the earliest
          [worstBy, worst] = [off, { zone: z, temp: t, day: d, hour: h }];
      }
    }),
  );
  r = { cost: cool + heat + fan, cool, heat, fan, bad, worst };
  cache.set(key, r);
  return r;
}

export const ALL_PLANS: readonly Plan[] = FANS.flatMap((fan) => TERMINALS.flatMap((terminals) => SATS.flatMap((sat) => OAS.map((oa) => ({ fan, terminals, sat, oa })))));
/** Costs within this of the lowest comfortable plan count as best, compared before rounding. */
export const TOLERANCE = 1;
const lowest = () => Math.min(...ALL_PLANS.filter((p) => evaluate(p).bad === 0).map((p) => evaluate(p).cost));
export const isBest = (p: Plan) => evaluate(p).bad === 0 && evaluate(p).cost <= lowest() + TOLERANCE;

const usd = (n: number) => `$${n.toFixed(2)}`;
export function statusText(p: Plan): string {
  const r = evaluate(p);
  return `${T.status(usd(r.cost), usd(r.cool), usd(r.heat), usd(r.fan), r.bad)} ${isBest(p) ? T.found : T.notYet}`;
}
export const worstText = (p: Plan) => {
  const w = evaluate(p).worst;
  return w ? T.worst(T.zones[w.zone], w.temp.toFixed(1), T.days[w.day]!, `${String(w.hour).padStart(2, "0")}:00`) : "";
};
export const lessonText = (p: Plan) => (isBest(p) ? T.lesson : "");
export const FAN_OPTIONS = [...T.fan];
export const TERMINAL_OPTIONS = [...T.terminals];
export const SAT_OPTIONS = [...T.sat];
export const OA_OPTIONS = [...T.oa];
export const INTRO = T.intro;
export const DISCLAIMER = T.disclaimer;
