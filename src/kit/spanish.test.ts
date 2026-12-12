// L-2, L-4 (specs/localization.md): ?locale=es picks the Spanish tables; Spanish keeps every number and drops English.
import { afterEach, describe, expect, it, vi } from "vitest";
import { pickLocale } from "./locale";

const NUMBERS = /\d[\d,.]*\d|\d/g;
const ENGLISH = /\b(the|and|of|with|your|yr|walls|windows|heating|cooling|budget|target|points?|right|wrong|baseline|proposed)\b/i;

async function load(locale: string) {
  vi.resetModules();
  vi.stubGlobal("location", { search: `?locale=${locale}` });
  return {
    lh: await import("../leaky-house/model"),
    fr: await import("../fast-or-right/model"),
    rp: await import("../rated-performance/model"),
    plan: await import("../retrofit-plan/model"),
    planT: (await import("../retrofit-plan/strings")).T,
    ps: await import("../portfolio-standard/model"),
    psT: (await import("../portfolio-standard/strings")).T,
    bp: await import("../balance-point/model"),
    bpT: (await import("../balance-point/strings")).T,
    pk: await import("../peak-shaver/model"),
    pkT: (await import("../peak-shaver/strings")).T,
    sb: await import("../setback-showdown/model"),
    sbT: (await import("../setback-showdown/strings")).T,
    ff: await import("../fault-finder/model"),
    ffT: (await import("../fault-finder/strings")).T,
    al: await import("../air-loop-builder/model"),
    alT: (await import("../air-loop-builder/strings")).T,
    lhT: (await import("../leaky-house/strings")).T,
    frT: (await import("../fast-or-right/strings")).T,
    rpT: (await import("../rated-performance/strings")).T,
    kit: [(await import("./strings")).RECORD_T, (await import("./strings")).LANGUAGE_T],
  };
}
type Loaded = Awaited<ReturnType<typeof load>>;

/** Every string the three models generate, over every level and design, in a fixed order. */
function generated({ lh, fr, rp, plan, ps, bp, pk, sb, ff, al }: Loaded): string[] {
  const out: string[] = [];
  for (const level of lh.ALL_LEVELS) {
    const start = lh.startDesign(level);
    out.push(...lh.introLines(level), lh.nextStepQuestion(level), lh.disclaimerFor(level), lh.parText(level), lh.predictionText(level, 1), lh.predictionText(level, 2));
    for (const d of lh.allDesigns(level)) {
      const r = lh.evaluate(d, level);
      out.push(lh.outcomeText(r, level), lh.starsText(r, level), lh.changeText(start, d, level), lh.debriefText(d, level), lh.houseViewLabel(r.loss, level));
      out.push(...lh.breakdownLines(r.loss), ...lh.moneyLines(d, level), lh.nextStepText(d, level, null), lh.nextStepText(d, level, "roof"));
    }
  }
  out.push(lh.changeText(null, lh.DEFAULT_DESIGN, lh.levelById("denver")), ...lh.GLOSSARY, ...lh.MORE_TERMS, lh.MONEY_NOTE, lh.PREDICTION_QUESTION);
  fr.ROUNDS.forEach((r, i) => {
    out.push(fr.questionText(i));
    for (const c of fr.CHOICES) out.push(c.label, fr.resultText(c.id, r));
  });
  out.push(fr.TRAINING_TEXT, fr.INTRO, fr.scoreText(-8), fr.finalText(42), fr.debriefText(), fr.DISCLAIMER);
  for (const use of [0, 1, 2]) {
    for (const c of rp.allChoices(use)) out.push(rp.statusText(c), ...rp.modelLines(c), rp.unregulatedText(c), rp.bestText(c));
  }
  for (const q of rp.QUIZ) for (const b of rp.QUIZ_BUTTONS) out.push(rp.quizFeedback(q.id, b.answer));
  out.push(...[0, 1, 6].map(rp.quizPrompt), rp.quizScoreText({ walls: "reference" }), rp.POINTS_TEXT, rp.INTRO, rp.DISCLAIMER);
  let s = plan.START_PLAN;
  for (const year of [["walls:r13", "air:sealed"], [], ["windows:double"]] as const) {
    for (const id of year) s = plan.buy(s, id);
    out.push(plan.statusText(s));
    s = plan.finishYear(s);
  }
  out.push(...plan.ALL_STEPS.map((x) => x.label), ...plan.yearLines(s), ...plan.resultLines(s), plan.statusText(s), plan.INTRO, plan.DISCLAIMER);
  let p = ps.START;
  for (const buys of [[0, 1, 2, 3, 4, 4], [], [0]]) {
    for (const i of buys) p = ps.buy(p, i);
    out.push(ps.statusText(p), ...ps.buildingLines(p));
    p = ps.finishPeriod(p);
  }
  out.push(...ps.ALL_STEPS.map((x) => x.label), ...ps.periodLines(p), ...ps.resultLines(p), ps.statusText(p), ps.INTRO, ps.DISCLAIMER);
  for (const d of [bp.START, { size: 30000, kw: 10 }, { size: 48000, kw: 5 }]) out.push(bp.statusText(d), ...bp.tableLines(d), bp.lessonText(d));
  out.push(bp.BACKUP_OPTIONS[0]!, bp.INTRO, bp.DISCLAIMER); // the other options are only numbers and units, the same in both languages
  const pkBest = { start: 21, rate: 7.2, process: 5, battery: "shave" } as const;
  for (const p of [pk.START, pkBest, { ...pkBest, start: 0 }]) out.push(pk.statusText(p), pk.hourlyText(p), pk.lessonText(p));
  out.push(...pk.RATE_OPTIONS, ...pk.BATTERY_OPTIONS, pk.INTRO, pk.DISCLAIMER); // the time options are the same in both languages
  for (const p of [sb.START, { ...sb.START, setback: 8, recovery: 3 }, { equip: "heatpump", setback: 8, recovery: 3, style: "jump" } as const, { equip: "heatpump", setback: 4, recovery: 3, style: "ramp" } as const])
    out.push(sb.statusText(p), sb.lessonText(p));
  out.push(sb.SETBACK_OPTIONS[0]!, ...sb.EQUIP_OPTIONS, ...sb.STYLE_OPTIONS, sb.INTRO, sb.DISCLAIMER); // the other options are numbers and times only
  for (const c of ff.CASES) out.push(...ff.trendLines(c), ...[1, 2, 3, 4].map((a) => ff.feedbackText(c, a)));
  const allRight = [1, 4, 3, 2].reduce((a, k, i) => ff.choose(a, i, k), ff.START);
  out.push(ff.statusText(ff.START), ff.statusText(allRight), ff.lessonText(allRight), ff.caseTitle(0), ...ff.ANSWER_OPTIONS, ff.INTRO, ff.DISCLAIMER);
  for (const p of [al.START, { fan: "variable", terminals: "vav-reheat", sat: "55", oa: "economizer" } as const, { fan: "variable", terminals: "vav-only", sat: "55", oa: "economizer" } as const, { fan: "variable", terminals: "vav-reheat", sat: "outdoor", oa: "economizer" } as const])
    out.push(al.statusText(p), al.lessonText(p), al.worstText(p));
  out.push(...al.FAN_OPTIONS, ...al.TERMINAL_OPTIONS, ...al.SAT_OPTIONS, ...al.OA_OPTIONS, al.INTRO, al.DISCLAIMER);
  return out;
}

/** Every plain string in a table (functions are covered by `generated`). */
const tableStrings = (t: unknown): string[] =>
  typeof t === "string" ? [t] : t && typeof t === "object" ? Object.values(t).flatMap(tableStrings) : [];

afterEach(() => vi.unstubAllGlobals());

describe("Spanish (#31)", () => {
  it("L-2 picks Spanish only for ?locale=es", () => {
    expect(pickLocale("?locale=es")).toBe("es");
    expect(pickLocale("?locale=en")).toBe("en");
    expect(pickLocale("")).toBe("en");
    expect(pickLocale("?locale=fr")).toBe("en");
    expect(pickLocale("?x=1&locale=es")).toBe("es");
  });

  it("L-4 every generated Spanish string has the English numbers, in order", async () => {
    const en = generated(await load("en"));
    const es = generated(await load("es"));
    expect(es).toHaveLength(en.length);
    const mismatches = en.map((e, i) => [e, es[i]!] as const).filter(([e, s]) => JSON.stringify(e.match(NUMBERS)) !== JSON.stringify(s.match(NUMBERS)));
    expect(mismatches).toEqual([]);
    expect(es.filter((s, i) => (s === "") !== (en[i] === ""))).toEqual([]); // no string emptied or added
    expect(es.filter((s, i) => s !== "" && s === en[i])).toEqual([]); // nothing left untranslated
  });

  it("L-4 no English words remain in Spanish text or tables", async () => {
    const all = await load("es");
    const text = [...generated(all), ...tableStrings(all.lhT), ...tableStrings(all.frT), ...tableStrings(all.rpT), ...tableStrings(all.planT), ...tableStrings(all.psT), ...tableStrings(all.bpT), ...tableStrings(all.pkT), ...tableStrings(all.sbT), ...tableStrings(all.ffT), ...tableStrings(all.alT), ...tableStrings(all.kit)];
    expect(text.filter((s) => ENGLISH.test(s) && !/^English$/.test(s))).toEqual([]);
  });

  it("examples: Denver money lines (F1) and intro", async () => {
    const { lh } = await load("es");
    const denver = lh.levelById("denver");
    expect(lh.introLines(denver)).toEqual([
      "Baja la carga de calefacción anual de la casa por debajo de la meta sin pasarte del presupuesto.",
      "El calor se escapa por las paredes, las ventanas y las fugas de aire: mira por dónde se va antes de gastar.",
    ]);
    expect(lh.moneyLines({ wall: "r13", window: "double", air: "sealed" }, denver)).toEqual([
      "Factura anual de energía: $749 (casa actual $1,458).",
      "CO₂ anual: 3.9 toneladas métricas (casa actual 7.6).",
      "Mejoras: $11,500, ahorro de $709 al año: recuperación simple en 16.2 años.",
      "Costo a 20 años (mejoras más 20 años de facturas a precios de 2024): $26,480.",
      "Diseño ganador más barato a 20 años: paredes (R-13), ventanas (doble vidrio) y sellado de aire (hermético, 0.25 ACH), $14,000 por adelantado y $26,380 en 20 años.",
    ]);
  });
});
