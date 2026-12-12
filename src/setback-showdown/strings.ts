// Every player-facing string in Setback Showdown (#29): the model and both builds read text only from here.
import { pick } from "../kit/locale";

export const en = {
  intro:
    "A house in Minneapolis is kept at 68°F from 06:00 to 22:00. Turn the thermostat down at night, then choose when and how it comes back up. Try it with a gas furnace and with a heat pump that has electric backup strips. Find the lowest January bill with no cold hours while the family is awake (below 67°F).",
  groups: { equip: "Heating", setback: "Night setback", recovery: "Recovery starts", style: "Recovery" },
  equip: ["Gas furnace", "Heat pump with backup strips"] as readonly string[],
  setback: (deg: number) => (deg === 0 ? "None" : `${deg}°F`),
  style: ["Jump to 68°F", "Ramp 2°F an hour"] as readonly string[],
  less: (d: string) => `${d} less than no setback`,
  more: (d: string) => `${d} more than no setback`,
  same: "the same as no setback",
  statusGas: (bill: string, vs: string, cold: string) => `January gas bill ${bill}, ${vs}. Cold hours while awake: ${cold}.`,
  statusHp: (bill: string, vs: string, cold: string, strips: string) =>
    `January electric bill ${bill}, ${vs}. Cold hours while awake: ${cold}. Backup strips on for ${strips} hours.`,
  found: "Lowest bill with no cold hours, within $2: you found it.",
  notYet: "Not yet the lowest bill with no cold hours.",
  lessonGas:
    "With a furnace, a night setback saves: the cooler house loses less heat, and the furnace has the power to recover quickly. Just start recovery early enough to be back at 68°F by 06:00.",
  lessonHp:
    "With a heat pump, a night setback doesn't pay. Jumping back to 68°F turns on the backup strips, which use two to three times as much electricity for the same heat, so every jump costs more than no setback. A small setback with a slow ramp at best breaks even.",
  disclaimer:
    "Outdoor temperatures are the 1991–2020 hourly normals for January at the Minneapolis–St. Paul airport: a typical January, without the cold snaps that make recovery harder and that need the strips even with no setback. A ramp keeps rising after 06:00 until it reaches 68°F. Prices are 2024 Minnesota residential averages. The house, the equipment and the thermostat logic are illustrative.",
  ui: { title: "Setback Showdown", prototypeTitle: "Setback Showdown (prototype)" },
};
export type Strings = typeof en;

// US Spanish, informal; numbers, units, times and $ amounts as in English (specs/localization.md).
export const es: Strings = {
  intro:
    "Una casa en Minneapolis se mantiene a 68°F de 06:00 a 22:00. Baja el termostato de noche y luego elige cuándo y cómo vuelve a subir. Pruébalo con una calefacción central de gas y con una bomba de calor que tiene resistencias eléctricas de respaldo. Busca la factura de enero más baja sin horas frías mientras la familia está despierta (por debajo de 67°F).",
  groups: { equip: "Calefacción", setback: "Reducción nocturna", recovery: "La recuperación empieza", style: "Recuperación" },
  equip: ["Calefacción central de gas", "Bomba de calor con resistencias de respaldo"],
  setback: (deg) => (deg === 0 ? "Ninguna" : `${deg}°F`),
  style: ["Subir de golpe a 68°F", "Subir 2°F por hora"],
  less: (d) => `${d} menos que sin reducción`,
  more: (d) => `${d} más que sin reducción`,
  same: "igual que sin reducción",
  statusGas: (bill, vs, cold) => `Factura de gas de enero ${bill}, ${vs}. Horas frías con la familia despierta: ${cold}.`,
  statusHp: (bill, vs, cold, strips) =>
    `Factura de electricidad de enero ${bill}, ${vs}. Horas frías con la familia despierta: ${cold}. Resistencias encendidas ${strips} horas.`,
  found: "La factura más baja sin horas frías, con $2 de margen: la encontraste.",
  notYet: "Todavía no es la factura más baja sin horas frías.",
  lessonGas:
    "Con calefacción central de gas, bajar el termostato de noche ahorra: la casa más fresca pierde menos calor, y el equipo tiene potencia para recuperarse rápido. Solo empieza la recuperación con tiempo para estar a 68°F a las 06:00.",
  lessonHp:
    "Con una bomba de calor, bajar el termostato de noche no compensa. Subir de golpe a 68°F enciende las resistencias de respaldo, que gastan de dos a tres veces más electricidad por el mismo calor, así que cada subida de golpe cuesta más que no bajarlo. Una reducción pequeña con una subida lenta, como mucho, queda igual.",
  disclaimer:
    "Las temperaturas exteriores son las normales por hora de enero de 1991–2020 del aeropuerto de Minneapolis–St. Paul: un enero típico, sin las olas de frío que hacen más difícil la recuperación y que encienden las resistencias aun sin reducción. Una subida lenta sigue después de las 06:00 hasta llegar a 68°F. Los precios son promedios residenciales de Minnesota en 2024. La casa, los equipos y la lógica del termostato son ilustrativos.",
  ui: { title: "Duelo de termostatos", prototypeTitle: "Duelo de termostatos (prototipo)" },
};
export const T: Strings = pick({ en, es });
