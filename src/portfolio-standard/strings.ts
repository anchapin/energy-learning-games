// Every player-facing string in Portfolio Standard (#24): the model and both builds read text only from here.
import { pick } from "../kit/locale";

export const en = {
  buildings: ["Office in Atlanta", "School in Seattle", "Hotel in Denver", "Office in Minneapolis", "Clinic in Fairbanks"] as const,
  levels: ["none", "tune-up", "deep retrofit"] as const,
  intro:
    "You manage five buildings for 10 years. A standard sets an energy-use target for each one and tightens it twice; a building over its target pays a fine every year. You get $2,000,000 each period for retrofits, and money you don't spend carries over. Keep the 10-year cost of retrofits, energy bills and fines as low as you can.",
  status: (period: number, of: number, from: number, to: number, money: string, pct: number, bills: string, fines: string) =>
    `Period ${period} of ${of} (years ${from}–${to}). Money available: ${money}. Target: ${pct}% of each building's starting energy use. Bills ${bills} and fines ${fines} a year with this period's choices.`,
  statusDone: (total: string, best: string) => `Plan finished. 10-year cost: ${total} (best plan ${best}).`,
  buildingLine: (name: string, level: string, eui: string, target: string, fine: string) =>
    `${name}: ${level}, energy use ${eui} kBtu/ft² against a target of ${target}. Fine ${fine} a year.`,
  step: (name: string, level: string, cost: string) => `${name}: ${level} (+${cost})`,
  bought: (name: string, levels: string) => `${name} (${levels})`,
  periodLine: (period: number, retrofits: string, spent: string, bills: string, fines: string) =>
    `Period ${period}: ${retrofits}, ${spent}. Bills ${bills} and fines ${fines} a year.`,
  noRetrofits: "no retrofits",
  foundBest: "You found the best plan.",
  bestPeriod: (period: number, retrofits: string) => `period ${period}: ${retrofits}`,
  bestPlan: (periods: string[]) => `The best plan: ${periods.join("; ")}.`,
  lesson:
    "Tune up every building first. Then, counting the fines you avoid, spend each period's money right away on the deep retrofits that pay back by year 10, biggest saving first. On energy bills alone none of them pays back; where one doesn't pay back even with the fines avoided, as at the school in Seattle, paying the fine is cheaper.",
  disclaimer:
    "Energy bills use 2024 state-average commercial prices (sources in the project's spec), held flat with no discounting. The standard is invented and its fine is set high so the choice matters; the buildings, the retrofit costs and savings, and the budget are illustrative and copy no real program.",
  list: (items: string[]) => (items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`),
  ui: {
    title: "Portfolio Standard",
    prototypeTitle: "Portfolio Standard (prototype)",
    buildingsHeading: "Your buildings",
    retrofits: "Retrofits this period",
    restart: "Start this period over",
    finish: (period: number) => `Finish period ${period}`,
    again: "Plan again",
  },
};
export type Strings = Omit<typeof en, "buildings" | "levels"> & { buildings: readonly string[]; levels: readonly string[] };

// US Spanish, informal; numbers, units, $ amounts and city names as in English (specs/localization.md).
export const es: Strings = {
  buildings: ["Oficina en Atlanta", "Escuela en Seattle", "Hotel en Denver", "Oficina en Minneapolis", "Clínica en Fairbanks"],
  levels: ["ninguna", "puesta a punto", "renovación profunda"],
  intro:
    "Administras cinco edificios durante 10 años. Una norma fija un límite de consumo de energía para cada uno y lo endurece dos veces; un edificio que supera su límite paga una multa cada año. Recibes $2,000,000 en cada periodo para renovaciones, y el dinero que no gastes se acumula. Mantén lo más bajo posible el costo de 10 años en renovaciones, facturas de energía y multas.",
  status: (period, of, from, to, money, pct, bills, fines) =>
    `Periodo ${period} de ${of} (años ${from}–${to}). Dinero disponible: ${money}. Límite: ${pct}% del consumo inicial de energía de cada edificio. Facturas de ${bills} y multas de ${fines} al año con lo elegido en este periodo.`,
  statusDone: (total, best) => `Plan terminado. Costo de 10 años: ${total} (mejor plan ${best}).`,
  buildingLine: (name, level, eui, target, fine) => `${name}: ${level}, consumo de energía ${eui} kBtu/ft² frente a un límite de ${target}. Multa de ${fine} al año.`,
  step: (name, level, cost) => `${name}: ${level} (+${cost})`,
  bought: (name, levels) => `${name} (${levels})`,
  periodLine: (period, retrofits, spent, bills, fines) => `Periodo ${period}: ${retrofits}, ${spent}. Facturas de ${bills} y multas de ${fines} al año.`,
  noRetrofits: "sin renovaciones",
  foundBest: "Encontraste el mejor plan.",
  bestPeriod: (period, retrofits) => `periodo ${period}: ${retrofits}`,
  bestPlan: (periods) => `El mejor plan: ${periods.join("; ")}.`,
  lesson:
    "Primero haz una puesta a punto en cada edificio. Luego, contando las multas que evitas, gasta enseguida el dinero de cada periodo en las renovaciones profundas que se pagan antes del año 10, primero la que más ahorra. Solo con las facturas de energía ninguna se paga; donde una no se paga ni contando las multas, como en la escuela de Seattle, pagar la multa sale más barato.",
  disclaimer:
    "Las facturas de energía usan precios comerciales promedio del estado en 2024 (fuentes en la especificación del proyecto), sin cambios de precio y sin tasa de descuento. La norma es inventada y su multa es alta a propósito para que la decisión importe; los edificios, los costos y ahorros de las renovaciones y el presupuesto son ilustrativos y no copian ningún programa real.",
  list: (items) => (items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} y ${items.at(-1)}`),
  ui: {
    title: "Estándar de cartera",
    prototypeTitle: "Estándar de cartera (prototipo)",
    buildingsHeading: "Tus edificios",
    retrofits: "Renovaciones de este periodo",
    restart: "Empezar este periodo de nuevo",
    finish: (period) => `Terminar el periodo ${period}`,
    again: "Planear de nuevo",
  },
};
export const T: Strings = pick({ en, es });
