// Fault Finder (#27, specs/fault-finder.md): diagnose air-handler faults from a day of trends. Pure; shared by both builds.
import april from "../../data/noaa-msp-april-15-hourly-normals.json";
import { T } from "./strings";

// Illustrative (spec "Data").
const K = 1.08 * 4000; // Btu/h per °F of air temperature change
const FAN_KW = 3;
const RAT = 72;
const SAT = 55;
const MIN_OA = 0.2;
const HEAT_DT = 40;
const COOL_DT = 25;
const OVERRIDE = 0.3; // the heating valve command is held at 30%
const OAT: readonly number[] = april.april_15_f;

export const CASES = ["override", "normal", "schedule", "damper"] as const;
export type Case = (typeof CASES)[number];
/** Answer index per case: 1 heating and cooling, 2 damper, 3 schedule, 4 no fault (0 = not diagnosed). */
export const ANSWER: Record<Case, number> = { override: 1, damper: 2, schedule: 3, normal: 4 };
export const TREND_HOURS = [0, 3, 6, 9, 12, 15, 18, 21] as const;

export type Hour = { fan: boolean; oat: number; damper: number; mixed: number; supply: number; heat: number; cool: number };
export function hour(h: number, c: Case): Hour {
  const oat = OAT[h]!;
  if (!(c === "schedule" || (h >= 6 && h < 18))) return { fan: false, oat, damper: 0, mixed: NaN, supply: NaN, heat: 0, cool: 0 };
  // shortcut: mixing to 55°F is the whole economizer because April 15 never reaches 55°F (tested); add the 55–65°F full-open band for warmer days.
  let damper = Math.min(1, Math.max(MIN_OA, (RAT - SAT) / (RAT - oat)));
  let actual = damper;
  if (c === "damper") [actual, damper] = [1, MIN_OA]; // stuck open; seeing cold mixed air, the controller commands its minimum
  const mixed = actual * oat + (1 - actual) * RAT;
  const held = c === "override" ? OVERRIDE : 0;
  const heat = Math.min(1, held + Math.max(0, SAT - (mixed + held * HEAT_DT)) / HEAT_DT);
  const cool = Math.min(1, Math.max(0, mixed + heat * HEAT_DT - SAT) / COOL_DT);
  return { fan: true, oat, damper, mixed, supply: SAT, heat, cool };
}
export const day = (c: Case): Hour[] => OAT.map((_, h) => hour(h, c));
export function waste(c: Case): { heatKbtu: number; coolKbtu: number; fanKwh: number } {
  const sum = (f: (x: Hour) => number, of: Case) => day(of).reduce((s, x) => s + f(x), 0);
  const extra = (f: (x: Hour) => number) => sum(f, c) - sum(f, "normal");
  return {
    heatKbtu: Math.round(extra((x) => K * x.heat * HEAT_DT) / 1000),
    coolKbtu: Math.round(extra((x) => K * x.cool * COOL_DT) / 1000),
    fanKwh: Math.round(extra((x) => (x.fan ? FAN_KW : 0))),
  };
}

const pct = (x: number) => String(Math.round(x * 100));
const deg = (x: number) => x.toFixed(1);
export const trendLines = (c: Case): string[] =>
  TREND_HOURS.map((h) => {
    const x = hour(h, c);
    const at = `${String(h).padStart(2, "0")}:00`;
    return x.fan ? T.on(at, deg(x.oat), deg(x.mixed), deg(x.supply), pct(x.damper), pct(x.heat), pct(x.cool)) : T.off(at, deg(x.oat));
  });
export function feedbackText(c: Case, answer: number): string {
  if (answer === 0) return "";
  if (answer !== ANSWER[c]) return `${T.wrong} ${T.clue[c]}`;
  const w = waste(c);
  const on = day(c).find((x) => x.fan)!;
  const evidence = { override: T.evidence.override(pct(on.heat), pct(on.cool)), normal: T.evidence.normal(), schedule: T.evidence.schedule(), damper: T.evidence.damper(pct(on.damper)) }[c];
  const cost = { override: T.waste.override(String(w.heatKbtu), String(w.coolKbtu)), normal: T.waste.normal(), schedule: T.waste.schedule(String(w.fanKwh)), damper: T.waste.damper(String(w.heatKbtu)) }[c];
  return `${T.right} ${evidence} ${cost}`;
}
/** now: each case's current answer; first: its first answer, which is what counts, so trying every option scores nothing. */
export type Answers = { readonly now: readonly number[]; readonly first: readonly number[] };
export const START: Answers = { now: [0, 0, 0, 0], first: [0, 0, 0, 0] };
export const choose = (a: Answers, i: number, k: number): Answers => ({
  now: a.now.map((v, j) => (j === i ? k : v)),
  first: a.first.map((v, j) => (j === i && v === 0 ? k : v)),
});
const right = (list: readonly number[]) => CASES.filter((c, i) => list[i] === ANSWER[c]).length;
export const score = (a: Answers) => right(a.now);
export const statusText = (a: Answers) => `${T.status(right(a.now))} ${T.firstTry(right(a.first))}${right(a.now) === 4 ? ` ${T.allRight}` : ""}`;
export const lessonText = (a: Answers) => (right(a.now) === 4 ? T.lesson : "");
export const ANSWER_OPTIONS = [...T.answers];
export const caseTitle = (i: number) => T.caseTitle(i + 1);
export const INTRO = T.intro;
export const DISCLAIMER = T.disclaimer;
