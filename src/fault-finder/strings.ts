// Every player-facing string in Fault Finder (#27): the model and both builds read text only from here.
import { pick } from "../kit/locale";

export const en = {
  intro:
    "Four air handlers ran through the same spring day with the same controls: on from 06:00 to 18:00, supply air at 55°F, and an economizer that brings in cool outdoor air instead of running the coils. Three have a fault. Read each trend and diagnose it.",
  caseTitle: (n: number) => `Air handler ${n}`,
  diagnosis: "Diagnosis",
  answers: ["Not diagnosed yet", "Heating and cooling at the same time", "Outdoor-air damper stuck open", "Running on an all-day schedule", "No fault"] as readonly string[],
  on: (hour: string, out: string, mixed: string, supply: string, damper: string, heat: string, cool: string) =>
    `${hour}: outdoor ${out}°F, mixed air ${mixed}°F, supply air ${supply}°F, outdoor-air damper ${damper}%, heating valve ${heat}%, cooling valve ${cool}%.`,
  off: (hour: string, out: string) => `${hour}: outdoor ${out}°F, fan off.`,
  right: "Right.",
  wrong: "Not this one.",
  evidence: {
    override: (heat: string, cool: string) => `Both valves are open in the same hours: heating ${heat}% and cooling ${cool}%.`,
    normal: () => "Every reading is what the controls should do: the economizer holds mixed air at 55°F, so neither coil runs.",
    schedule: () => "The fan runs all night: the unit is on an all-day schedule.",
    damper: (damper: string) => `Mixed air follows outdoor air while the damper command says ${damper}%: the damper is stuck open.`,
  },
  waste: {
    override: (heat: string, cool: string) => `It wastes ${heat} kBtu of heating and ${cool} kBtu of cooling a day.`,
    normal: () => "Nothing is wasted.",
    schedule: (kwh: string) => `It wastes ${kwh} kWh of fan energy a day, and it ventilates an empty building all night.`,
    damper: (heat: string) => `It wastes ${heat} kBtu of heating a day.`,
  },
  clue: {
    override: "Look at the heating and cooling valves in the same hour.",
    normal: "Every reading here is what the controls should do.",
    schedule: "Look at the night hours.",
    damper: "Compare mixed air with outdoor air.",
  },
  status: (n: number) => `Diagnosed correctly: ${n} of 4.`,
  firstTry: (n: number) => `Right on the first try: ${n}.`,
  allRight: "All four: well done.",
  lesson:
    "Each fault leaves a signature: heating and cooling valves open together; mixed air that follows outdoor air whatever the damper command says; a fan running at night. Check the signatures before you trust the commands.",
  disclaimer:
    "Outdoor temperatures are the 1991–2020 hourly normals for April 15 at the Minneapolis–St. Paul airport. The air handler, its controls and the faults are illustrative. Valve and damper positions are the controller's commands, as a building automation system records them. Times are local standard time. In air handler 1 the heating valve command was left at 30% by hand, and the cooling plant is allowed to run in cool weather.",
  ui: { title: "Fault Finder", prototypeTitle: "Fault Finder (prototype)" },
};
export type Strings = typeof en;

// US Spanish, informal; numbers, units, times and $ amounts as in English (specs/localization.md).
export const es: Strings = {
  intro:
    "Cuatro manejadoras de aire funcionaron el mismo día de primavera con los mismos controles: encendidas de 06:00 a 18:00, aire de suministro a 55°F y un economizador que usa aire exterior fresco en vez de los serpentines. Tres tienen una falla. Lee cada tendencia y haz el diagnóstico.",
  caseTitle: (n) => `Manejadora ${n}`,
  diagnosis: "Diagnóstico",
  answers: ["Sin diagnóstico", "Calefacción y enfriamiento a la vez", "Compuerta de aire exterior trabada abierta", "Funciona con un horario de todo el día", "Sin falla"],
  on: (hour, out, mixed, supply, damper, heat, cool) =>
    `${hour}: exterior ${out}°F, aire mezclado ${mixed}°F, aire de suministro ${supply}°F, compuerta de aire exterior ${damper}%, válvula de calefacción ${heat}%, válvula de enfriamiento ${cool}%.`,
  off: (hour, out) => `${hour}: exterior ${out}°F, ventilador apagado.`,
  right: "Correcto.",
  wrong: "No es eso.",
  evidence: {
    override: (heat, cool) => `Las dos válvulas están abiertas a la misma hora: calefacción ${heat}% y enfriamiento ${cool}%.`,
    normal: () => "Cada lectura es lo que deben hacer los controles: el economizador mantiene el aire mezclado a 55°F, así que ningún serpentín funciona.",
    schedule: () => "El ventilador funciona toda la noche: la unidad tiene un horario de todo el día.",
    damper: (damper) => `El aire mezclado sigue al aire exterior mientras la orden de la compuerta dice ${damper}%: la compuerta está trabada abierta.`,
  },
  waste: {
    override: (heat, cool) => `Desperdicia ${heat} kBtu de calefacción y ${cool} kBtu de enfriamiento al día.`,
    normal: () => "No se desperdicia nada.",
    schedule: (kwh) => `Desperdicia ${kwh} kWh del ventilador al día, y ventila un edificio vacío toda la noche.`,
    damper: (heat) => `Desperdicia ${heat} kBtu de calefacción al día.`,
  },
  clue: {
    override: "Mira las válvulas de calefacción y enfriamiento a la misma hora.",
    normal: "Cada lectura aquí es lo que deben hacer los controles.",
    schedule: "Mira las horas de la noche.",
    damper: "Compara el aire mezclado con el aire exterior.",
  },
  status: (n) => `Diagnósticos correctos: ${n} de 4.`,
  firstTry: (n) => `Correctos al primer intento: ${n}.`,
  allRight: "Las cuatro: bien hecho.",
  lesson:
    "Cada falla deja una huella: válvulas de calefacción y enfriamiento abiertas a la vez; aire mezclado que sigue al aire exterior diga lo que diga la orden de la compuerta; un ventilador encendido de noche. Revisa las huellas antes de confiar en las órdenes.",
  disclaimer:
    "Las temperaturas exteriores son las normales por hora de 1991–2020 para el 15 de abril en el aeropuerto de Minneapolis–St. Paul. La manejadora, sus controles y las fallas son ilustrativos. Las posiciones de válvulas y compuertas son las órdenes del controlador, como las registra un sistema de automatización del edificio. Las horas son hora estándar local. En la manejadora 1 alguien dejó a mano la orden de la válvula de calefacción en 30%, y la planta de enfriamiento puede funcionar con tiempo fresco.",
  ui: { title: "Buscafallas", prototypeTitle: "Buscafallas (prototipo)" },
};
export const T: Strings = pick({ en, es });
