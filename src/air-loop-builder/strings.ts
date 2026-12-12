// Every player-facing string in Air Loop Builder (#28): the model and both builds read text only from here.
import { pick } from "../kit/locale";

export const en = {
  intro:
    "Build the air loop for a small Minneapolis office with three zones: a core that needs cooling all year, and south and north zones that need heat on winter mornings. Find the lowest cost over three typical days with every zone between 70 and 75°F from 06:00 to 18:00.",
  groups: { fan: "Supply fan", terminals: "Zone terminals", sat: "Supply-air setpoint", oa: "Outdoor air" },
  fan: ["Constant speed", "Variable speed"] as readonly string[],
  terminals: ["Constant volume with reheat", "VAV with reheat", "VAV, no reheat"] as readonly string[],
  sat: ["Fixed 55°F", "Reset by outdoor temperature (55–62°F)", "Reset by the warmest zone (55–62°F)"] as readonly string[],
  oa: ["Minimum (20%)", "Economizer (up to 100% below 70°F)"] as readonly string[],
  status: (total: string, cool: string, heat: string, fan: string, bad: number) =>
    `Three typical days cost ${total}: cooling ${cool}, heating ${heat}, fan ${fan}. Zone-hours outside 70–75°F: ${bad} of 108.`,
  found: "Lowest cost with every zone comfortable, within $1: you found it.",
  notYet: "Not yet the lowest cost with every zone comfortable.",
  zones: { core: "the core", south: "the south zone", north: "the north zone" },
  days: ["January", "April", "July"] as readonly string[],
  worst: (zone: string, temp: string, day: string, hour: string) => `Worst: ${zone} at ${temp}°F, ${day} ${hour}.`,
  lesson:
    "Each piece has a job. VAV boxes with reheat let one supply temperature serve a core that needs cooling all year and perimeter zones that need heat; without reheat the north and south zones go cold on winter mornings, and constant volume reheats air it has just cooled. A variable-speed fan turns lower airflow into savings, and an economizer cools with outdoor air for free. Resetting supply air by outdoor temperature starves the core of cooling. Here the core also holds a warmest-zone reset at 56.5°F, so it costs a little more.",
  disclaimer:
    "Outdoor temperatures are the 1991–2020 hourly normals for January 15, April 15 and July 15 at the Minneapolis–St. Paul airport, in local standard time. Prices are 2024 Minnesota commercial averages. The building, its zones, the equipment and the controls are illustrative; reheat coils supply air at up to 95°F.",
  ui: { title: "Air Loop Builder", prototypeTitle: "Air Loop Builder (prototype)" },
};
export type Strings = typeof en;

// US Spanish, informal; numbers, units, times and $ amounts as in English (specs/localization.md).
export const es: Strings = {
  intro:
    "Arma el sistema de aire de una pequeña oficina en Minneapolis con tres zonas: un núcleo que necesita enfriamiento todo el año, y zonas sur y norte que necesitan calefacción en las mañanas de invierno. Busca el costo más bajo en tres días típicos con cada zona entre 70 y 75°F de 06:00 a 18:00.",
  groups: { fan: "Ventilador de suministro", terminals: "Terminales de zona", sat: "Punto de ajuste del aire de suministro", oa: "Aire exterior" },
  fan: ["Velocidad constante", "Velocidad variable"],
  terminals: ["Volumen constante con recalentamiento", "VAV con recalentamiento", "VAV, sin recalentamiento"],
  sat: ["Fija en 55°F", "Reajuste según la temperatura exterior (55–62°F)", "Reajuste según la zona más caliente (55–62°F)"],
  oa: ["Mínimo (20%)", "Economizador (hasta 100% por debajo de 70°F)"],
  status: (total, cool, heat, fan, bad) =>
    `Tres días típicos cuestan ${total}: enfriamiento ${cool}, calefacción ${heat}, ventilador ${fan}. Horas-zona fuera de 70–75°F: ${bad} de 108.`,
  found: "El costo más bajo con todas las zonas cómodas, con $1 de margen: lo encontraste.",
  notYet: "Todavía no es el costo más bajo con todas las zonas cómodas.",
  zones: { core: "el núcleo", south: "la zona sur", north: "la zona norte" },
  days: ["enero", "abril", "julio"],
  worst: (zone, temp, day, hour) => `Peor lectura: ${zone} a ${temp}°F, ${day} a las ${hour}.`,
  lesson:
    "Cada pieza tiene su función. Las cajas VAV con recalentamiento permiten que una sola temperatura de suministro atienda un núcleo que necesita enfriamiento todo el año y zonas perimetrales que necesitan calefacción; sin recalentamiento las zonas norte y sur se enfrían en las mañanas de invierno, y el volumen constante recalienta aire que acaba de enfriar. Un ventilador de velocidad variable convierte el menor caudal en ahorro, y un economizador enfría gratis con aire exterior. Ajustar el aire de suministro según la temperatura exterior deja al núcleo sin enfriamiento. Aquí el núcleo también mantiene el ajuste por la zona más caliente en 56.5°F, así que cuesta un poco más.",
  disclaimer:
    "Las temperaturas exteriores son las normales por hora de 1991–2020 para el 15 de enero, el 15 de abril y el 15 de julio en el aeropuerto de Minneapolis–St. Paul, en hora estándar local. Los precios son promedios comerciales de Minnesota en 2024. El edificio, sus zonas, los equipos y los controles son ilustrativos; los serpentines de recalentamiento entregan aire a 95°F como máximo.",
  ui: { title: "Constructor de sistemas de aire", prototypeTitle: "Constructor de sistemas de aire (prototipo)" },
};
export const T: Strings = pick({ en, es });
