// Every player-facing string in Balance Point (#25): the model and both builds read text only from here.
import { pick } from "../kit/locale";

export const en = {
  intro:
    "Size a heat pump for a house in Minneapolis. As it gets colder the house needs more heat and the heat pump can deliver less; the temperature where the two are equal is the balance point. Below it, backup heat makes up the rest, or the house gets cold. Every hour of 25 years of real weather is played through. Find the lowest 15-year cost with no cold hours.",
  sizeGroup: "Heat pump size (rated at 47°F)",
  backupGroup: "Backup heat",
  sizeOption: (btu: string, cost: string) => `${btu} Btu/h (${cost})`,
  backupOption: (kw: number, cost: string) => (kw === 0 ? `None (${cost})` : `${kw} kW (${cost})`),
  status: (bp: string, cold: string, kwh: string, bill: string, total: string) =>
    `Balance point ${bp}°F. Cold hours in 25 years: ${cold}. Average year: ${kwh} kWh, ${bill}. 15-year cost ${total}.`,
  found: "Lowest cost with no cold hours, within $100: you found it.",
  notYet: "Not yet the lowest cost with no cold hours.",
  row: (t: number, load: string, cap: string, backup: string, short: boolean) =>
    `At ${t}°F: the house needs ${load} Btu/h; the heat pump gives ${cap} and the backup ${backup}.${short ? " Short." : ""}`,
  tableHeading: "Heat needed and heat available",
  lesson:
    "Go up a size only while 15 years of bill savings beat the extra cost; each size up saves less than the one before. Then add just enough backup to cover the coldest hours on record, and no more.",
  disclaimer:
    "Temperatures are the hourly readings from 2000 to 2024 at the Minneapolis–St. Paul airport (coldest −27.9°F); the bill is for the average year. Electricity is at the 2024 Minnesota residential average price, held flat with no discounting. The house, the heat pump's capacity and efficiency curves, and all costs are illustrative.",
  ui: { title: "Balance Point", prototypeTitle: "Balance Point (prototype)" },
};
export type Strings = typeof en;

// US Spanish, informal; numbers, units, $ amounts and city names as in English (specs/localization.md).
export const es: Strings = {
  intro:
    "Elige el tamaño de una bomba de calor para una casa en Minneapolis. Cuanto más frío hace, más calor necesita la casa y menos puede dar la bomba de calor; la temperatura en que las dos se igualan es el punto de equilibrio. Por debajo, la calefacción de respaldo aporta el resto, o la casa se enfría. Se recorre cada hora de 25 años de clima real. Busca el menor costo a 15 años sin horas frías.",
  sizeGroup: "Tamaño de la bomba de calor (nominal a 47°F)",
  backupGroup: "Calefacción de respaldo",
  sizeOption: (btu, cost) => `${btu} Btu/h (${cost})`,
  backupOption: (kw, cost) => (kw === 0 ? `Ninguna (${cost})` : `${kw} kW (${cost})`),
  status: (bp, cold, kwh, bill, total) =>
    `Punto de equilibrio ${bp}°F. Horas frías en 25 años: ${cold}. Año promedio: ${kwh} kWh, ${bill}. Costo a 15 años ${total}.`,
  found: "El menor costo sin horas frías, con $100 de margen: lo encontraste.",
  notYet: "Todavía no es el menor costo sin horas frías.",
  row: (t, load, cap, backup, short) =>
    `A ${t}°F: la casa necesita ${load} Btu/h; la bomba de calor da ${cap} y el respaldo ${backup}.${short ? " Falta calor." : ""}`,
  tableHeading: "Calor necesario y calor disponible",
  lesson:
    "Sube de tamaño solo mientras el ahorro de 15 años en la factura supere el costo extra; cada tamaño más grande ahorra menos que el anterior. Luego agrega solo el respaldo necesario para cubrir las horas más frías registradas, y nada más.",
  disclaimer:
    "Las temperaturas son las lecturas por hora de 2000 a 2024 en el aeropuerto de Minneapolis–St. Paul (la más fría, −27.9°F); la factura es la del año promedio. La electricidad está al precio residencial promedio de Minnesota en 2024, sin cambios de precio y sin tasa de descuento. La casa, las curvas de capacidad y eficiencia de la bomba de calor y todos los costos son ilustrativos.",
  ui: { title: "Punto de equilibrio", prototypeTitle: "Punto de equilibrio (prototipo)" },
};
export const T: Strings = pick({ en, es });
