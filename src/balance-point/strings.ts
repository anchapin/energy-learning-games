// Every player-facing string in Balance Point (#25): the model and both builds read text only from here.
import { pick } from "../kit/locale";

export const en = {
  intro:
    "Size a heat pump for a house in Minneapolis. As it gets colder the house needs more heat and the heat pump can deliver less; the temperature where the two are equal is the balance point. Below it, backup heat makes up the rest, or the house gets cold. Find the lowest 15-year cost with no cold hours.",
  sizeGroup: "Heat pump size (rated at 47°F)",
  backupGroup: "Backup heat",
  sizeOption: (btu: string, cost: string) => `${btu} Btu/h (${cost})`,
  backupOption: (kw: number, cost: string) => (kw === 0 ? `None (${cost})` : `${kw} kW (${cost})`),
  status: (bp: string, cold: string, kwh: string, bill: string, total: string) =>
    `Balance point ${bp}°F. Cold year: ${cold} cold hours. Normal year: ${kwh} kWh, ${bill} a year. 15-year cost ${total}.`,
  found: "Lowest cost with no cold hours: you found it.",
  notYet: "Not yet the lowest cost with no cold hours.",
  row: (t: number, load: string, cap: string, backup: string, short: boolean) =>
    `At ${t}°F: the house needs ${load} Btu/h; the heat pump gives ${cap} and the backup ${backup}.${short ? " Short." : ""}`,
  tableHeading: "Heat needed and heat available",
  lesson:
    "Size the heat pump to carry the house down to a balance point between 10 and 20°F and let a little backup cover the coldest hours. A smaller unit runs on resistance heat; a bigger one costs more and cycles in mild weather, so it saves almost nothing.",
  disclaimer:
    "Temperatures are the 1991–2020 hourly climate normals for the Minneapolis–St. Paul airport; the cold year uses each hour's 10th percentile (sources in the project's spec). Electricity is at the 2024 Minnesota residential average price, held flat with no discounting. The house, the heat pump's capacity and efficiency curves, and all costs are illustrative.",
  ui: { title: "Balance Point", prototypeTitle: "Balance Point (prototype)" },
};
export type Strings = typeof en;

// US Spanish, informal; numbers, units, $ amounts and city names as in English (specs/localization.md).
export const es: Strings = {
  intro:
    "Elige el tamaño de una bomba de calor para una casa en Minneapolis. Cuanto más frío hace, más calor necesita la casa y menos puede dar la bomba de calor; la temperatura en que las dos se igualan es el punto de equilibrio. Por debajo, la calefacción de respaldo pone el resto, o la casa se enfría. Busca el menor costo a 15 años sin horas frías.",
  sizeGroup: "Tamaño de la bomba de calor (nominal a 47°F)",
  backupGroup: "Calefacción de respaldo",
  sizeOption: (btu, cost) => `${btu} Btu/h (${cost})`,
  backupOption: (kw, cost) => (kw === 0 ? `Ninguna (${cost})` : `${kw} kW (${cost})`),
  status: (bp, cold, kwh, bill, total) =>
    `Punto de equilibrio ${bp}°F. Año frío: ${cold} horas frías. Año normal: ${kwh} kWh, ${bill} al año. Costo a 15 años ${total}.`,
  found: "El menor costo sin horas frías: lo encontraste.",
  notYet: "Todavía no es el menor costo sin horas frías.",
  row: (t, load, cap, backup, short) =>
    `A ${t}°F: la casa necesita ${load} Btu/h; la bomba de calor da ${cap} y el respaldo ${backup}.${short ? " Falta calor." : ""}`,
  tableHeading: "Calor necesario y calor disponible",
  lesson:
    "Elige una bomba de calor que mantenga la casa hasta un punto de equilibrio de entre 10 y 20°F, y deja que un poco de respaldo cubra las horas más frías. Una unidad más chica funciona con calor de resistencia; una más grande cuesta más y se prende y apaga cuando no hace tanto frío, así que casi no ahorra.",
  disclaimer:
    "Las temperaturas son las normales climáticas por hora de 1991–2020 del aeropuerto de Minneapolis–St. Paul; el año frío usa el percentil 10 de cada hora (fuentes en la especificación del proyecto). La electricidad está al precio residencial promedio de Minnesota en 2024, sin cambios de precio y sin tasa de descuento. La casa, las curvas de capacidad y eficiencia de la bomba de calor y todos los costos son ilustrativos.",
  ui: { title: "Punto de equilibrio", prototypeTitle: "Punto de equilibrio (prototipo)" },
};
export const T: Strings = pick({ en, es });
