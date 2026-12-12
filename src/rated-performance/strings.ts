// Every player-facing string in Rated Performance (#31): the model and both builds read text only from here.
// Numbers arrive already formatted.
import { pick } from "../kit/locale";

export const en = {
  groups: {
    use: { name: "Building use", options: ["Light plug loads (10 MMBtu/yr)", "Typical plug loads (20 MMBtu/yr)", "Heavy plug loads (40 MMBtu/yr)"] },
    wall: { name: "Walls", options: ["R-13 (reference)", "R-21 (+$3,000)"] },
    window: { name: "Windows", options: ["Double pane (reference)", "Triple pane (+$5,000)"] },
    air: { name: "Air sealing", options: ["Sealed, 0.5 ACH (reference)", "Tight, 0.25 ACH (+$2,500)"] },
    lpd: { name: "Lighting", options: ["1.0 W/ft² (reference)", "0.7 W/ft² (+$1,500)", "0.5 W/ft² (+$3,000)"] },
    cop: { name: "Heat pump", options: ["COP 2.5 (reference)", "COP 3.0 (+$2,500)", "COP 3.5 (+$5,000)"] },
  },
  overBudget: "Over budget.",
  pointsHead: (points: number, max: number) => `${points} of ${max} points.`,
  status: (head: string, proposed: string, baseline: string, pct: string, cost: string, budget: string) =>
    `${head} Proposed ${proposed} MMBtu/yr vs baseline ${baseline}: ${pct}% better. Cost ${cost} of ${budget} budget.`,
  modelNames: { baseline: "Baseline", proposed: "Proposed" },
  modelLine: (name: string, heating: string, lighting: string, plug: string, total: string) =>
    `${name}: heating ${heating}, lighting ${lighting}, plug and process ${plug}, total ${total} MMBtu/yr.`,
  unregulated: (plug: string) => `Plug and process loads: ${plug} MMBtu/yr in both models.`,
  unregulatedWithout: (head: string, without: string, pct: string) => `${head} Without them this design would be ${without}% better instead of ${pct}%.`,
  best: (best: number, max: number) => `Most points possible here: ${best} of ${max}.`,
  bestReached: (best: number, max: number) => `Most points possible here: ${best} of ${max}. You reached the most points possible here.`,
  pointsRule: "Points: 5% better earns 1 point, 10% 2, 15% 3, 20% 4, 25% or more 5.",
  intro:
    "Rating systems often award energy points by comparing two models of one building: a baseline built by fixed rules, and your proposed design. First set up the baseline, then design to earn points within the budget.",
  disclaimer:
    "A simplified teaching version in the style of a performance-rating method, not any official method or rating system. It compares energy use, not energy cost, and counts heating, lighting and plug loads only. The heating degree-days are a real 1991–2020 climate normal (sources in the project's spec); every other value, including floor area, lighting hours, plug loads, reference values, efficiencies, costs and point thresholds, is illustrative.",
  quizQuestion: "What does the baseline model use?",
  // name: as a heading; mid: mid-sentence.
  quiz: {
    walls: { label: "Walls", mid: "walls" },
    windows: { label: "Windows", mid: "windows" },
    air: { label: "Air leakage", mid: "air leakage" },
    lighting: { label: "Lighting power", mid: "lighting power" },
    heating: { label: "Heating efficiency", mid: "heating efficiency" },
    plug: { label: "Plug and process loads", mid: "plug and process loads" },
  },
  quizButtons: { reference: "Reference value", same: "Same as proposed" },
  quizRegulatedRight: (name: string) =>
    `Right: this is a regulated input, so the baseline uses the method's fixed reference value for ${name} and every design is measured against the same yardstick.`,
  quizRegulatedWrong: (name: string) =>
    `Not quite: this is a regulated input, so the baseline uses the method's fixed reference value for ${name}. Copying the design would let the design grade itself.`,
  quizUnregulatedRight: "Right: plug and process loads are unregulated, so both models use the same value, whatever the design.",
  quizUnregulatedWrong:
    "Not quite: plug and process loads are unregulated, so both models use the same value. The design can't change them, so they can't earn or lose points.",
  quizScore: (right: number, of: number) => `Baseline rules: ${right} of ${of} right.`,
  quizPrompt: (n: number, of: number, label: string, question: string) => `Input ${n} of ${of}: ${label}. ${question}`,
  quizDone: "Baseline set up: all six inputs answered.",
  ui: {
    title: "Rated Performance",
    prototypeTitle: "Rated Performance (prototype)",
    part1: "Part 1: set up the baseline",
    part2: "Part 2: design to earn points",
    nextInput: "Next input",
  },
};
export type Strings = typeof en;

// US Spanish, informal; numbers, units and $ amounts as in English (specs/localization.md).
export const es: Strings = {
  groups: {
    use: { name: "Uso del edificio", options: ["Cargas de enchufe ligeras (10 MMBtu/año)", "Cargas de enchufe típicas (20 MMBtu/año)", "Cargas de enchufe altas (40 MMBtu/año)"] },
    wall: { name: "Paredes", options: ["R-13 (referencia)", "R-21 (+$3,000)"] },
    window: { name: "Ventanas", options: ["Doble vidrio (referencia)", "Triple vidrio (+$5,000)"] },
    air: { name: "Sellado de aire", options: ["Sellado, 0.5 ACH (referencia)", "Hermético, 0.25 ACH (+$2,500)"] },
    lpd: { name: "Iluminación", options: ["1.0 W/ft² (referencia)", "0.7 W/ft² (+$1,500)", "0.5 W/ft² (+$3,000)"] },
    cop: { name: "Bomba de calor", options: ["COP 2.5 (referencia)", "COP 3.0 (+$2,500)", "COP 3.5 (+$5,000)"] },
  },
  overBudget: "Fuera de presupuesto.",
  pointsHead: (points, max) => `${points} de ${max} puntos.`,
  status: (head, proposed, baseline, pct, cost, budget) =>
    `${head} Propuesto ${proposed} MMBtu/año frente a la línea base ${baseline}: ${pct}% mejor. Costo ${cost} de ${budget} de presupuesto.`,
  modelNames: { baseline: "Línea base", proposed: "Propuesto" },
  modelLine: (name, heating, lighting, plug, total) =>
    `${name}: calefacción ${heating}, iluminación ${lighting}, enchufes y procesos ${plug}, total ${total} MMBtu/año.`,
  unregulated: (plug) => `Cargas de enchufes y procesos: ${plug} MMBtu/año en ambos modelos.`,
  unregulatedWithout: (head, without, pct) => `${head} Sin ellas, este diseño sería ${without}% mejor en vez de ${pct}%.`,
  best: (best, max) => `Máximo de puntos posible aquí: ${best} de ${max}.`,
  bestReached: (best, max) => `Máximo de puntos posible aquí: ${best} de ${max}. Alcanzaste el máximo de puntos posible aquí.`,
  pointsRule: "Puntos: 5% mejor da 1 punto, 10% 2, 15% 3, 20% 4, 25% o más 5.",
  intro:
    "Los sistemas de certificación suelen otorgar puntos de energía comparando dos modelos del mismo edificio: una línea base construida con reglas fijas y tu diseño propuesto. Primero arma la línea base y luego diseña para ganar puntos dentro del presupuesto.",
  disclaimer:
    "Una versión didáctica simplificada al estilo de un método de calificación de desempeño, no un método ni sistema de certificación oficial. Compara el consumo de energía, no su costo, y solo cuenta calefacción, iluminación y cargas de enchufe. Los grados-día de calefacción son una normal climática real de 1991–2020 (fuentes en la especificación del proyecto); todos los demás valores, incluidos el área, las horas de iluminación, las cargas de enchufe, los valores de referencia, las eficiencias, los costos y los umbrales de puntos, son ilustrativos.",
  quizQuestion: "¿Qué usa el modelo de línea base?",
  quiz: {
    walls: { label: "Paredes", mid: "las paredes" },
    windows: { label: "Ventanas", mid: "las ventanas" },
    air: { label: "Fugas de aire", mid: "las fugas de aire" },
    lighting: { label: "Potencia de iluminación", mid: "la potencia de iluminación" },
    heating: { label: "Eficiencia de calefacción", mid: "la eficiencia de calefacción" },
    plug: { label: "Cargas de enchufes y procesos", mid: "las cargas de enchufes y procesos" },
  },
  quizButtons: { reference: "Valor de referencia", same: "Igual que el propuesto" },
  quizRegulatedRight: (name) =>
    `Correcto: es una entrada regulada, así que la línea base usa el valor fijo de referencia del método para ${name} y cada diseño se mide con la misma vara.`,
  quizRegulatedWrong: (name) =>
    `No exactamente: es una entrada regulada, así que la línea base usa el valor fijo de referencia del método para ${name}. Copiar el diseño dejaría que el diseño se calificara a sí mismo.`,
  quizUnregulatedRight: "Correcto: las cargas de enchufes y procesos no están reguladas, así que ambos modelos usan el mismo valor, sea cual sea el diseño.",
  quizUnregulatedWrong:
    "No exactamente: las cargas de enchufes y procesos no están reguladas, así que ambos modelos usan el mismo valor. El diseño no puede cambiarlas, así que no pueden ganar ni perder puntos.",
  quizScore: (right, of) => `Reglas de la línea base: ${right} de ${of} correctas.`,
  quizPrompt: (n, of, label, question) => `Entrada ${n} de ${of}: ${label}. ${question}`,
  quizDone: "Línea base lista: las seis entradas respondidas.",
  ui: {
    title: "Desempeño calificado",
    prototypeTitle: "Desempeño calificado (prototipo)",
    part1: "Parte 1: arma la línea base",
    part2: "Parte 2: diseña para ganar puntos",
    nextInput: "Siguiente entrada",
  },
};
export const T: Strings = pick({ en, es });
