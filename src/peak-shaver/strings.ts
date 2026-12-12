// Every player-facing string in Peak Shaver (#26): the model and both builds read text only from here.
import { pick } from "../kit/locale";

export const en = {
  intro:
    "A small business pays $0.10 per kWh from 21:00 to 07:00, $0.15 from 07:00 to 16:00 and $0.30 from 16:00 to 21:00. It also pays two demand charges each month: $15 per kW of its highest hour from 16:00 to 21:00, and $5 per kW of its highest hour of the day. Choose when the two delivery vans charge and how fast, when a 3-hour, 15 kW process runs, and how the battery runs. Find the lowest monthly bill.",
  groups: { start: "Vans start charging", rate: "Charger", process: "Process starts", battery: "Battery" },
  rateOption: (kw: string) => `${kw} kW per van`,
  battery: ["Off", "On a clock: full power from 16:00", "Flatten 16:00–21:00"] as readonly string[],
  status: (energy: string, on: string, onKw: string, onAt: string, fac: string, facKw: string, facAt: string, bill: string) =>
    `Energy ${energy}. On-peak demand ${on} (${onKw} kW at ${onAt}). Maximum demand ${fac} (${facKw} kW at ${facAt}). Monthly bill ${bill}.`,
  notFull: "The vans are not full by 07:00. Choose a faster charger or an earlier start.",
  found: "Lowest bill: you found it.",
  notYet: "Not yet the lowest bill.",
  hourly: (list: string) => `Load by hour (kW): ${list}`,
  lesson:
    "Move what can wait out of 16:00–21:00, and spread it so no hour piles up: charge the vans slowly and run the process in the quietest hours. Then let the battery flatten the on-peak window instead of running on a clock. Each demand charge is set by a single hour, so one piled-up hour costs all month.",
  disclaimer:
    "The tariff, the loads, the vans and the battery are illustrative; no real utility's rates are used. A month is 22 identical weekdays, and demand is measured by the hour (real meters usually use 15 minutes).",
  ui: { title: "Peak Shaver", prototypeTitle: "Peak Shaver (prototype)" },
};
export type Strings = typeof en;

// US Spanish, informal; numbers, units, times and $ amounts as in English (specs/localization.md).
export const es: Strings = {
  intro:
    "Un pequeño negocio paga $0.10 por kWh de 21:00 a 07:00, $0.15 de 07:00 a 16:00 y $0.30 de 16:00 a 21:00. También paga dos cargos por demanda cada mes: $15 por kW de su hora más alta de 16:00 a 21:00, y $5 por kW de su hora más alta del día. Elige cuándo y qué tan rápido se cargan las dos camionetas de reparto, cuándo funciona un proceso de 3 horas y 15 kW, y cómo funciona la batería. Busca la factura mensual más baja.",
  groups: { start: "Las camionetas empiezan a cargar", rate: "Cargador", process: "El proceso empieza", battery: "Batería" },
  rateOption: (kw) => `${kw} kW por camioneta`,
  battery: ["Apagada", "Con horario: a toda potencia desde las 16:00", "Aplanar 16:00–21:00"],
  status: (energy, on, onKw, onAt, fac, facKw, facAt, bill) =>
    `Energía ${energy}. Demanda en horas pico ${on} (${onKw} kW a las ${onAt}). Demanda máxima del día ${fac} (${facKw} kW a las ${facAt}). Factura mensual ${bill}.`,
  notFull: "Las camionetas no están cargadas a las 07:00. Elige un cargador más rápido o empieza antes.",
  found: "La factura más baja: la encontraste.",
  notYet: "Todavía no es la factura más baja.",
  hourly: (list) => `Demanda por hora (kW): ${list}`,
  lesson:
    "Saca de la franja de 16:00–21:00 lo que puede esperar, y repártelo para que ninguna hora se amontone: carga las camionetas despacio y ejecuta el proceso en las horas más tranquilas. Luego deja que la batería aplane la franja de horas pico en vez de funcionar con horario. Cada cargo por demanda lo fija una sola hora, así que una hora amontonada se paga todo el mes.",
  disclaimer:
    "La tarifa, los consumos, las camionetas y la batería son ilustrativos; no se usan las tarifas de ninguna compañía real. Un mes son 22 días laborables iguales, y la demanda se mide por hora (los medidores reales suelen usar 15 minutos).",
  ui: { title: "Recorta el pico", prototypeTitle: "Recorta el pico (prototipo)" },
};
export const T: Strings = pick({ en, es });
