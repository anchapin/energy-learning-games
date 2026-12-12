// Every player-facing string in Leaky House (#31): the model and both builds read text only from here.
// Numbers arrive already formatted; word order and grammar (lists, plurals) live here, so a language can change them.
import { pick } from "../kit/locale";

const lowerFirst = (s: string) => (/^[A-Z][a-z]/.test(s) ? s.charAt(0).toLowerCase() + s.slice(1) : s); // not "R-30"

export const en = {
  options: {
    walls: ["R-7 (existing)", "R-13", "R-21"],
    windows: ["Single pane (existing)", "Double pane", "Triple pane"],
    air: ["Leaky, 1.0 ACH (existing)", "Sealed, 0.5 ACH", "Tight, 0.25 ACH"],
    roof: ["R-11 (existing)", "R-30", "R-49"],
    foundation: ["Uninsulated (existing)", "R-10", "R-20"],
    system: ["Electric furnace and old AC (existing)", "Heat pump", "High-efficiency heat pump"],
  },
  levels: {
    atlanta: { name: "Atlanta" },
    seattle: { name: "Seattle" },
    denver: { name: "Denver" },
    minneapolis: { name: "Minneapolis" },
    fairbanks: { name: "Fairbanks" },
    "minneapolis-attic": { name: "Minneapolis", label: "Minneapolis: attic" },
    "denver-basement": { name: "Denver", label: "Denver: basement" },
    "atlanta-summer": { name: "Atlanta", label: "Atlanta: summer" },
    "denver-heat-pump": { name: "Denver", label: "Denver: heat pump" },
  },
  // noun: after an option label ("R-13 walls"); title: a heading; name: mid-sentence.
  paths: {
    walls: { noun: "walls", title: "Walls", name: "walls", plural: true },
    windows: { noun: "windows", title: "Windows", name: "windows", plural: true },
    air: { noun: "air sealing", title: "Air leaks", name: "air leaks", plural: true },
    roof: { noun: "roof", title: "Roof", name: "the roof", plural: false },
    foundation: { noun: "foundation", title: "Foundation", name: "the foundation", plural: false },
  },
  /** An option with its path, e.g. "R-13 walls"; mid-sentence options start lower-case. */
  optionPhrase: (label: string, noun: string, first: boolean) => `${first ? label : lowerFirst(label)} ${noun}`,
  systemPhrase: (label: string) => lowerFirst(label),
  list: (items: string[]) => (items.length > 1 ? `${items.slice(0, -1).join(", ")} and ${items.at(-1)}` : items.join("")),

  disclaimer:
    "Simplified model: heating only (no cooling, sun or internal gains). Heating degree-days are real 1991–2020 climate normals (sources in the project's spec); insulation values, air leakage and costs are illustrative, not measured data.",
  coolingDisclaimer:
    "Simplified model: heating and cooling through the walls, windows, roof, foundation and air leaks only, with no sun or internal gains, which cause most of a real house's cooling load. Heating and cooling degree-days are real 1991–2020 climate normals (sources in the project's spec); insulation values, air leakage, system efficiencies and costs are illustrative, not measured data.",

  headline: { win: "Target met!", "too-leaky": "Still too leaky.", "over-budget": "Over budget." },
  tooMuchEnergy: "Still uses too much energy.",
  costLine: (cost: string, budget: string) => `Cost ${cost} of ${budget} budget.`,
  outcomeElectricity: (headline: string, energy: string, target: number, heating: string, cooling: string, cost: string) =>
    `${headline} Electricity use ${energy} MMBtu/yr (target ${target}); load: heating ${heating}, cooling ${cooling} MMBtu/yr. ${cost}`,
  outcomeCooling: (headline: string, total: string, heating: string, cooling: string, target: number, cost: string) =>
    `${headline} Heating and cooling load ${total} MMBtu/yr (heating ${heating}, cooling ${cooling}; target ${target}). ${cost}`,
  outcomeHeating: (headline: string, total: string, target: number, cost: string) => `${headline} Heating load ${total} MMBtu/yr (target ${target}). ${cost}`,
  breakdownLine: (title: string, value: string) => `${title}: ${value} MMBtu/yr`,
  breakdownTotal: (value: string) => `Total: ${value} MMBtu/yr`,

  parText: (par: string) => `Par for this level: ${par}`,
  stars3: "3 of 3 stars: you matched par.",
  stars2: "2 of 3 stars: within 25% of par. Can you match par?",
  stars1: (par: string) => `1 of 3 stars: par is ${par}. Can you win for less?`,

  changePrompt: "Change one option to see what it costs per MMBtu/yr saved.",
  changeNone: (name: string) => `${name}: no change in heating load.`,
  changeSaves: (name: string, cost: string, saved: string, per: string) => `${name}: ${cost} more, saves ${saved} MMBtu/yr: ${per} per MMBtu/yr saved.`,
  changeAdds: (name: string, saved: string, added: string) => `${name}: saves ${saved}, adds ${added} MMBtu/yr.`,

  debriefMoves: { heating: "loses the most heat", cooling: "moves the most heat (heating and cooling)" },
  debriefRemaining: { heating: "heat loss", cooling: "heat flow" },
  debrief: (p: { city: string; moves: string; startPath: string; startValue: string; startTotal: string; remaining: string; path: string; value: string; par: string; parCost: string; found: boolean }) =>
    `Debrief: the existing house in ${p.city} ${p.moves} through ${p.startPath} (${p.startValue} of ${p.startTotal} MMBtu/yr). ` +
    `Your biggest remaining ${p.remaining} is ${p.path} (${p.value} MMBtu/yr). ` +
    `The cheapest winning design here is ${p.par}, for ${p.parCost}.` +
    (p.found ? " You found it." : ""),

  predictionQuestion: "Predict: what is the fewest upgrades that can hit the target here?",
  upgrades: (n: number) => `${n} upgrade${n === 1 ? "" : "s"}`,
  predictionRight: (upgrades: string, city: string) => `Right: ${upgrades} is the fewest that can win in ${city}.`,
  predictionWrong: (upgrades: string, city: string) => `Not quite: the fewest that can win in ${city} is ${upgrades}.`,

  glossary: [
    "R-value: resistance to heat flow through insulation; higher insulates better.",
    "U-value: heat flow through a surface, in Btu per hour per square foot per °F; lower is better.",
    "ACH: air changes per hour, how often the house's air leaks out and is replaced.",
    "MMBtu: one million British thermal units, a unit of heat energy.",
    "Heating degree-days: how much colder than 65 °F it is, and for how long, over a year.",
  ],
  moreTerms: [
    "Cooling degree-days: how much warmer than 65 °F it is, and for how long, over a year.",
    "COP: coefficient of performance, the heat a system moves per unit of electricity it uses; higher is better.",
    "Simple payback: the years it takes for the yearly bill savings to repay the upgrade cost.",
  ],

  nextStepQuestion: "Predict before your next upgrade: one step up on which path shrinks its heat loss most?",
  nextStepQuestionCooling: "Predict before your next upgrade: one step up on which path shrinks its heating and cooling load most?",
  introWhat: { heating: "heating load", cooling: "heating and cooling load", electricity: "electricity use" },
  introMoves: { heating: "Heat escapes through", cooling: "Heat moves in and out through" },
  intro: (what: string, moves: string, where: string): [string, string] => [
    `Bring the house's yearly ${what} under the target without going over budget.`,
    `${moves} ${where}: look at where it goes before you spend.`,
  ],
  nextStepAllBest: "Every path is at its best option.",
  nextStepOther: (path: string, value: string) => `${path} ${value}`,
  nextStepDetail: (saving: string, others: string[]) => `${saving} MMBtu/yr${others.length ? ` (${others.join(", ")})` : ""}.`,
  nextStepRight: (best: string, detail: string) => `Right: one step up on ${best} saves the most: ${detail}`,
  nextStepAtBest: (guess: string, plural: boolean, best: string, detail: string) =>
    `Not quite: ${guess} ${plural ? "are already at their" : "is already at its"} best option. One step up on ${best} saves the most: ${detail}`,
  nextStepWrong: (best: string, detail: string) => `Not quite: one step up on ${best} saves the most: ${detail}`,

  houseView: (cooling: boolean, items: string[]) => `House view: ${cooling ? "heat-flow arrows (heating and cooling)" : "heat-loss arrows"}. ${items.join(", ")} MMBtu/yr.`,
  houseViewItem: (title: string, first: boolean, value: string) => `${first ? title : title.toLowerCase()} ${value}`,

  moneyNote:
    "Bills use 2024 state-average residential prices. CO₂ uses a combustion factor for gas and the state's 2024 power-plant rate for electricity. The gas furnace (80% efficient) and old AC efficiencies are illustrative; the 20-year cost holds prices at 2024 levels with no discounting.",
  moneyBill: (bill: string, start: string) => `Yearly energy bill: ${bill} (existing house ${start}).`,
  moneyCo2: (co2: string, start: string) => `Yearly CO₂: ${co2} metric tons (existing house ${start}).`,
  moneyNoUpgrades: "No upgrades yet.",
  moneyUpgrades: (cost: string, saving: string, payback: string) => `Upgrades: ${cost}, saving ${saving} a year: simple payback ${payback} years.`,
  moneyLifetime: (years: number, total: string) => `${years}-year cost (upgrades plus ${years} years of bills at 2024 prices): ${total}.`,
  moneyParBest: (years: number) => `Par is also the cheapest winning design over ${years} years.`,
  moneyBest: (years: number, design: string, cost: string, lifetime: string) =>
    `Cheapest winning design over ${years} years: ${design}, ${cost} upfront and ${lifetime} over ${years} years.`,

  ui: {
    title: "Leaky House",
    prototypeTitle: "Leaky House (prototype)",
    sound: "Sound",
    groups: { level: "Level", walls: "Walls", windows: "Windows", air: "Air sealing", roof: "Roof", foundation: "Foundation", system: "System" },
    terms: "Terms",
    barNote: "The black line on the bar is the target.",
    moneyTitle: "Money and carbon",
    moneySources: "Price and emission sources",
    dataSources: "Data sources",
  },
};
export type Strings = typeof en;

const capFirst = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

// US Spanish, informal; numbers, units, $ amounts and city names as in English (specs/localization.md).
export const es: Strings = {
  options: {
    walls: ["R-7 (actual)", "R-13", "R-21"],
    windows: ["Vidrio sencillo (actual)", "Doble vidrio", "Triple vidrio"],
    air: ["Con fugas, 1.0 ACH (actual)", "Sellado, 0.5 ACH", "Hermético, 0.25 ACH"],
    roof: ["R-11 (actual)", "R-30", "R-49"],
    foundation: ["Sin aislamiento (actual)", "R-10", "R-20"],
    system: ["Calentador eléctrico y aire acondicionado viejo (actual)", "Bomba de calor", "Bomba de calor de alta eficiencia"],
  },
  levels: {
    atlanta: { name: "Atlanta" },
    seattle: { name: "Seattle" },
    denver: { name: "Denver" },
    minneapolis: { name: "Minneapolis" },
    fairbanks: { name: "Fairbanks" },
    "minneapolis-attic": { name: "Minneapolis", label: "Minneapolis: ático" },
    "denver-basement": { name: "Denver", label: "Denver: sótano" },
    "atlanta-summer": { name: "Atlanta", label: "Atlanta: verano" },
    "denver-heat-pump": { name: "Denver", label: "Denver: bomba de calor" },
  },
  paths: {
    walls: { noun: "paredes", title: "Paredes", name: "las paredes", plural: true },
    windows: { noun: "ventanas", title: "Ventanas", name: "las ventanas", plural: true },
    air: { noun: "sellado de aire", title: "Fugas de aire", name: "las fugas de aire", plural: true },
    roof: { noun: "techo", title: "Techo", name: "el techo", plural: false },
    foundation: { noun: "cimientos", title: "Cimientos", name: "los cimientos", plural: true },
  },
  // Noun first, option in parentheses: "paredes (R-13)"; capitalised only at the start of a line.
  optionPhrase: (label, noun, first) => `${first ? capFirst(noun) : noun} (${lowerFirst(label)})`,
  systemPhrase: (label) => lowerFirst(label),
  list: (items) => (items.length > 1 ? `${items.slice(0, -1).join(", ")} y ${items.at(-1)}` : items.join("")),

  disclaimer:
    "Modelo simplificado: solo calefacción (sin enfriamiento, sol ni ganancias internas). Los grados-día de calefacción son normales climáticas reales de 1991–2020 (fuentes en la especificación del proyecto); los valores de aislamiento, las fugas de aire y los costos son ilustrativos, no datos medidos.",
  coolingDisclaimer:
    "Modelo simplificado: calefacción y enfriamiento solo a través de las paredes, las ventanas, el techo, los cimientos y las fugas de aire, sin sol ni ganancias internas, que causan la mayor parte de la carga de enfriamiento de una casa real. Los grados-día de calefacción y de enfriamiento son normales climáticas reales de 1991–2020 (fuentes en la especificación del proyecto); los valores de aislamiento, las fugas de aire, las eficiencias de los sistemas y los costos son ilustrativos, no datos medidos.",

  headline: { win: "¡Meta cumplida!", "too-leaky": "Todavía hay demasiadas fugas.", "over-budget": "Fuera de presupuesto." },
  tooMuchEnergy: "Todavía usa demasiada energía.",
  costLine: (cost, budget) => `Costo ${cost} de ${budget} de presupuesto.`,
  outcomeElectricity: (headline, energy, target, heating, cooling, cost) =>
    `${headline} Consumo de electricidad ${energy} MMBtu/año (meta ${target}); carga: calefacción ${heating}, enfriamiento ${cooling} MMBtu/año. ${cost}`,
  outcomeCooling: (headline, total, heating, cooling, target, cost) =>
    `${headline} Carga de calefacción y enfriamiento ${total} MMBtu/año (calefacción ${heating}, enfriamiento ${cooling}; meta ${target}). ${cost}`,
  outcomeHeating: (headline, total, target, cost) => `${headline} Carga de calefacción ${total} MMBtu/año (meta ${target}). ${cost}`,
  breakdownLine: (title, value) => `${title}: ${value} MMBtu/año`,
  breakdownTotal: (value) => `Total: ${value} MMBtu/año`,

  parText: (par) => `Par de este nivel: ${par}`,
  stars3: "3 de 3 estrellas: igualaste el par.",
  stars2: "2 de 3 estrellas: a menos del 25% del par. ¿Puedes igualar el par?",
  stars1: (par) => `1 de 3 estrellas: el par es ${par}. ¿Puedes ganar por menos?`,

  changePrompt: "Cambia una opción para ver cuánto cuesta cada MMBtu/año ahorrado.",
  changeNone: (name) => `${name}: sin cambio en la carga de calefacción.`,
  changeSaves: (name, cost, saved, per) => `${name}: ${cost} más, ahorra ${saved} MMBtu/año: ${per} por MMBtu/año ahorrado.`,
  changeAdds: (name, saved, added) => `${name}: ahorra ${saved}, suma ${added} MMBtu/año.`,

  debriefMoves: { heating: "pierde más calor", cooling: "mueve más calor (calefacción y enfriamiento)" },
  debriefRemaining: { heating: "pérdida de calor", cooling: "flujo de calor" },
  debrief: (p) =>
    `Resumen: la casa actual en ${p.city} ${p.moves} por ${p.startPath} (${p.startValue} de ${p.startTotal} MMBtu/año). ` +
    `Tu mayor ${p.remaining} restante es por ${p.path} (${p.value} MMBtu/año). ` +
    `El diseño ganador más barato aquí es ${p.par}, por ${p.parCost}.` +
    (p.found ? " Lo encontraste." : ""),

  predictionQuestion: "Predice: ¿cuál es el menor número de mejoras que puede alcanzar la meta aquí?",
  upgrades: (n) => `${n} mejora${n === 1 ? "" : "s"}`,
  predictionRight: (upgrades, city) => `Correcto: ${upgrades} es lo mínimo para ganar en ${city}.`,
  predictionWrong: (upgrades, city) => `No exactamente: lo mínimo para ganar en ${city} es ${upgrades}.`,

  glossary: [
    "Valor R: resistencia al paso del calor a través del aislamiento; más alto aísla mejor.",
    "Valor U: flujo de calor a través de una superficie, en Btu por hora por pie cuadrado por °F; más bajo es mejor.",
    "ACH: cambios de aire por hora, cuántas veces el aire de la casa se escapa y se reemplaza.",
    "MMBtu: un millón de unidades térmicas británicas, una unidad de energía térmica.",
    "Grados-día de calefacción: cuánto más frío que 65 °F hace, y por cuánto tiempo, durante un año.",
  ],
  moreTerms: [
    "Grados-día de enfriamiento: cuánto más calor que 65 °F hace, y por cuánto tiempo, durante un año.",
    "COP: coeficiente de rendimiento, el calor que un sistema mueve por unidad de electricidad que usa; más alto es mejor.",
    "Recuperación simple: los años que tarda el ahorro anual en la factura en pagar el costo de las mejoras.",
  ],

  nextStepQuestion: "Predice antes de tu próxima mejora: ¿subir un paso en qué ruta reduce más su pérdida de calor?",
  nextStepQuestionCooling: "Predice antes de tu próxima mejora: ¿subir un paso en qué ruta reduce más su carga de calefacción y enfriamiento?",
  introWhat: { heating: "la carga de calefacción", cooling: "la carga de calefacción y enfriamiento", electricity: "el consumo de electricidad" },
  introMoves: { heating: "El calor se escapa por", cooling: "El calor entra y sale por" },
  intro: (what, moves, where) => [
    `Baja ${what} anual de la casa por debajo de la meta sin pasarte del presupuesto.`,
    `${moves} ${where}: mira por dónde se va antes de gastar.`,
  ],
  nextStepAllBest: "Todas las rutas están en su mejor opción.",
  nextStepOther: (path, value) => `${path} ${value}`,
  nextStepDetail: (saving, others) => `${saving} MMBtu/año${others.length ? ` (${others.join(", ")})` : ""}.`,
  nextStepRight: (best, detail) => `Correcto: subir un paso en ${best} ahorra más: ${detail}`,
  nextStepAtBest: (guess, plural, best, detail) =>
    `No exactamente: ${guess} ${plural ? "ya están" : "ya está"} en su mejor opción. Subir un paso en ${best} ahorra más: ${detail}`,
  nextStepWrong: (best, detail) => `No exactamente: subir un paso en ${best} ahorra más: ${detail}`,

  houseView: (cooling, items) =>
    `Vista de la casa: ${cooling ? "flechas de flujo de calor (calefacción y enfriamiento)" : "flechas de pérdida de calor"}. ${items.join(", ")} MMBtu/año.`,
  houseViewItem: (title, first, value) => `${first ? title : title.toLowerCase()} ${value}`,

  moneyNote:
    "Las facturas usan precios residenciales promedio del estado en 2024. El CO₂ usa un factor de combustión para el gas y la tasa de las centrales eléctricas del estado en 2024 para la electricidad. Las eficiencias del calentador de gas (80%) y del aire acondicionado viejo son ilustrativas; el costo a 20 años mantiene los precios de 2024, sin tasa de descuento.",
  moneyBill: (bill, start) => `Factura anual de energía: ${bill} (casa actual ${start}).`,
  moneyCo2: (co2, start) => `CO₂ anual: ${co2} toneladas métricas (casa actual ${start}).`,
  moneyNoUpgrades: "Todavía no hay mejoras.",
  moneyUpgrades: (cost, saving, payback) => `Mejoras: ${cost}, ahorro de ${saving} al año: recuperación simple en ${payback} años.`,
  moneyLifetime: (years, total) => `Costo a ${years} años (mejoras más ${years} años de facturas a precios de 2024): ${total}.`,
  moneyParBest: (years) => `El par también es el diseño ganador más barato a ${years} años.`,
  moneyBest: (years, design, cost, lifetime) =>
    `Diseño ganador más barato a ${years} años: ${design}, ${cost} por adelantado y ${lifetime} en ${years} años.`,

  ui: {
    title: "Casa con fugas",
    prototypeTitle: "Casa con fugas (prototipo)",
    sound: "Sonido",
    groups: { level: "Nivel", walls: "Paredes", windows: "Ventanas", air: "Sellado de aire", roof: "Techo", foundation: "Cimientos", system: "Sistema" },
    terms: "Términos",
    barNote: "La línea negra en la barra es la meta.",
    moneyTitle: "Dinero y carbono",
    moneySources: "Fuentes de precios y emisiones",
    dataSources: "Fuentes de datos",
  },
};
export const T: Strings = pick({ en, es });
