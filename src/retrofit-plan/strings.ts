// Every player-facing string in Retrofit plan (#30): the model and both builds read text only from here.
// Option labels and path names come from Leaky House's table, so the two pages always agree.
import { pick } from "../kit/locale";

export const en = {
  intro:
    "You get $6,000 a year for three years to upgrade the Denver house; money you don't spend carries over. Each upgrade lowers the bill from the year you buy it. Choose the order that keeps 10 years of energy bills lowest.",
  status: (year: number, of: number, money: string, bill: string) => `Year ${year} of ${of}. Money available: ${money}. Bill with this year's upgrades: ${bill} a year.`,
  statusDone: (total: string, best: string) => `Plan finished. 10-year energy bills: ${total} (best plan ${best}).`,
  step: (group: string, label: string, cost: string) => `${group}: ${label} (+${cost})`,
  yearLine: (year: number, upgrades: string, spent: string, bill: string) => `Year ${year}: ${upgrades}, ${spent}. Bill ${bill} a year.`,
  noUpgrades: "no upgrades",
  foundBest: "You found the best plan.",
  bestYear: (year: number, upgrades: string) => `year ${year}: ${upgrades}`,
  bestPlan: (years: string[]) => `The best plan: ${years.join("; ")}.`,
  lesson: "Each year, choose the set of upgrades that gives the lowest bill for the money you have, not just the single biggest saver: unspent money saves nothing, and every saving repeats in each later year.",
  disclaimer:
    "Bills are the Denver house's yearly energy bill at 2024 state-average prices (sources in the project's spec), held flat with no discounting. Insulation values, air leakage, costs and the furnace efficiency are illustrative.",
  ui: {
    title: "Retrofit plan",
    prototypeTitle: "Retrofit plan (prototype)",
    upgrades: "Upgrades this year",
    restart: "Start this year over",
    finish: (year: number) => `Finish year ${year}`,
    again: "Plan again",
  },
};
export type Strings = typeof en;

// US Spanish, informal; numbers, units and $ amounts as in English (specs/localization.md).
export const es: Strings = {
  intro:
    "Tienes $6,000 al año durante tres años para mejorar la casa de Denver; el dinero que no gastes se acumula. Cada mejora baja la factura desde el año en que la compras. Elige el orden que haga más bajo lo que pagas de energía en 10 años.",
  status: (year, of, money, bill) => `Año ${year} de ${of}. Dinero disponible: ${money}. Factura con las mejoras de este año: ${bill} al año.`,
  statusDone: (total, best) => `Plan terminado. Total de facturas de energía en 10 años: ${total} (mejor plan ${best}).`,
  step: (group, label, cost) => `${group}: ${label} (+${cost})`,
  yearLine: (year, upgrades, spent, bill) => `Año ${year}: ${upgrades}, ${spent}. Factura ${bill} al año.`,
  noUpgrades: "sin mejoras",
  foundBest: "Encontraste el mejor plan.",
  bestYear: (year, upgrades) => `año ${year}: ${upgrades}`,
  bestPlan: (years) => `El mejor plan: ${years.join("; ")}.`,
  lesson: "Cada año, elige el conjunto de mejoras que deja la factura más baja con el dinero que tienes, no solo la mejora que más ahorra: el dinero sin gastar no ahorra nada, y cada ahorro se repite en cada año siguiente.",
  disclaimer:
    "Las facturas son la factura anual de energía de la casa de Denver a precios promedio del estado en 2024 (fuentes en la especificación del proyecto), sin cambios de precio y sin tasa de descuento. Los valores de aislamiento, las fugas de aire, los costos y la eficiencia del calentador son ilustrativos.",
  ui: {
    title: "Plan de mejoras",
    prototypeTitle: "Plan de mejoras (prototipo)",
    upgrades: "Mejoras de este año",
    restart: "Empezar este año de nuevo",
    finish: (year) => `Terminar el año ${year}`,
    again: "Planear de nuevo",
  },
};
export const T: Strings = pick({ en, es });
