// Every player-facing string in Peak Shaver (#26): the model and both builds read text only from here.
import { pick } from "../kit/locale";

export const en = {
  intro:
    "A small business pays for each kWh, more from 16:00 to 21:00, and two demand charges: one for its highest hour from 16:00 to 21:00 and one for its highest hour of the day. Choose when the two delivery vans charge and how fast, when a 3-hour, 15 kW process runs, and how the battery runs. Find the lowest monthly bill.",
  groups: { start: "Vans start charging", rate: "Charger", process: "Process starts", battery: "Battery" },
  rateOption: (kw: string) => `${kw} kW per van`,
  battery: ["Off", "On a clock: full power from 16:00", "Flatten 16:00–21:00"] as readonly string[],
  status: (energy: string, on: string, onKw: string, onAt: string, fac: string, facKw: string, facAt: string, bill: string) =>
    `Energy ${energy}. On-peak demand ${on} (${onKw} kW at ${onAt}). Facilities demand ${fac} (${facKw} kW at ${facAt}). Monthly bill ${bill}.`,
  notFull: "The vans are not full by 07:00. Choose a faster charger or an earlier start.",
  found: "Lowest bill: you found it.",
  notYet: "Not yet the lowest bill.",
  hourly: (list: string) => `Load by hour (kW): ${list}`,
  lesson:
    "Move what can wait out of 16:00–21:00, and don't stack it: charge the vans slowly and run the process after they finish. Then aim the battery at the highest hours, not at the clock. Each demand charge is set by a single hour, so one stacked hour costs all month.",
  disclaimer:
    "The tariff, the loads, the vans and the battery are illustrative; no real utility's rates are used. A month is 22 identical weekdays.",
  ui: { title: "Peak Shaver", prototypeTitle: "Peak Shaver (prototype)" },
};
export type Strings = typeof en;

// US Spanish, informal; numbers, units, times and $ amounts as in English (specs/localization.md).
export const es: Strings = {
  intro:
    "Un pequeño negocio paga cada kWh, más caro de 16:00 a 21:00, y dos cargos por demanda: uno por su hora más alta de 16:00 a 21:00 y otro por su hora más alta del día. Elige cuándo y qué tan rápido se cargan las dos camionetas de reparto, cuándo funciona un proceso de 3 horas y 15 kW, y cómo funciona la batería. Busca la factura mensual más baja.",
  groups: { start: "Las camionetas empiezan a cargar", rate: "Cargador", process: "El proceso empieza", battery: "Batería" },
  rateOption: (kw) => `${kw} kW por camioneta`,
  battery: ["Apagada", "Con horario: a toda potencia desde las 16:00", "Aplanar 16:00–21:00"],
  status: (energy, on, onKw, onAt, fac, facKw, facAt, bill) =>
    `Energía ${energy}. Demanda en horas pico ${on} (${onKw} kW a las ${onAt}). Demanda máxima del día ${fac} (${facKw} kW a las ${facAt}). Factura mensual ${bill}.`,
  notFull: "Las camionetas no están cargadas a las 07:00. Elige un cargador más rápido o empieza antes.",
  found: "La factura más baja: la encontraste.",
  notYet: "Todavía no es la factura más baja.",
  hourly: (list) => `Carga por hora (kW): ${list}`,
  lesson:
    "Saca de 16:00–21:00 lo que puede esperar, y no lo amontones: carga las camionetas despacio y haz el proceso cuando terminen. Luego apunta la batería a las horas más altas, no al reloj. Cada cargo por demanda lo fija una sola hora, así que una hora amontonada se paga todo el mes.",
  disclaimer:
    "La tarifa, las cargas, las camionetas y la batería son ilustrativas; no se usan las tarifas de ninguna compañía real. Un mes son 22 días laborables iguales.",
  ui: { title: "Recorta el pico", prototypeTitle: "Recorta el pico (prototipo)" },
};
export const T: Strings = pick({ en, es });
