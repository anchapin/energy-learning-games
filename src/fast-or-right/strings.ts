// Every player-facing string in Fast or Right? (#31): the model and both builds read text only from here.
// Numbers arrive already formatted.
import { pick } from "../kit/locale";

export const en = {
  choices: { full: "Run full simulation", confident: "Use surrogate, confident", unsure: "Use surrogate, flag as unsure" },
  points: (signed: string) => `${signed} points`,
  training: (min: number, max: number) => `The surrogate was trained on walls from R-${min} to R-${max}.`,
  question: (n: number, of: number, r: number) => `Round ${n} of ${of}. The client asks: what is the yearly wall heat loss with R-${r} walls?`,
  offBy: (pct: string, within: boolean) => `${pct} off, ${within ? "within" : "not within"} 10%`,
  resultFull: (full: string, points: string, surrogate: string, offBy: string) =>
    `Full simulation: ${full} MMBtu/yr. Exact, but slow: ${points}. The surrogate would have said ${surrogate} MMBtu/yr, ${offBy}.`,
  who: { confident: "Confident", unsure: "Flagged as unsure" },
  resultSurrogate: (surrogate: string, full: string, offBy: string, who: string, right: boolean, points: string) =>
    `Surrogate: ${surrogate} MMBtu/yr. Full simulation: ${full} MMBtu/yr. ${offBy}. ${who} and ${right ? "right" : "wrong"}: ${points}.`,
  intro:
    "A client asks six questions. For each, run the slow full simulation or ask the instant surrogate model, and say whether you trust it. A confident wrong answer costs the most.",
  score: (score: string) => `Score: ${score}`,
  final: (score: string, best: number) => `Final score ${score} of ${best}.`,
  debrief: (inside: string, outside: string) =>
    `Inside its training range the surrogate's CVRMSE is ${inside}. On this game's questions outside the range, it is ${outside}.`,
  disclaimer:
    "The full simulation here is a one-line heat-loss formula and the surrogate is a straight line fitted to it; neither is a real research model. Degree-days are a real climate normal; other values are illustrative.",
  ui: {
    title: "Fast or Right?",
    prototypeTitle: "Fast or Right? (prototype)",
    choosePrompt: "Choose how to answer this question.",
    next: "Next question",
    again: "Play again",
  },
};
export type Strings = typeof en;

// US Spanish, informal; numbers, units and $ amounts as in English (specs/localization.md).
export const es: Strings = {
  choices: { full: "Correr la simulación completa", confident: "Usar el sustituto, con confianza", unsure: "Usar el sustituto, marcar como dudoso" },
  points: (signed) => `${signed} puntos`,
  training: (min, max) => `El modelo sustituto se entrenó con paredes de R-${min} a R-${max}.`,
  question: (n, of, r) => `Ronda ${n} de ${of}. El cliente pregunta: ¿cuál es la pérdida anual de calor por las paredes con paredes R-${r}?`,
  offBy: (pct, within) => `${pct} de diferencia, ${within ? "dentro" : "fuera"} del 10%`,
  resultFull: (full, points, surrogate, offBy) =>
    `Simulación completa: ${full} MMBtu/año. Exacta, pero lenta: ${points}. El sustituto habría dicho ${surrogate} MMBtu/año, ${offBy}.`,
  who: { confident: "Con confianza", unsure: "Marcado como dudoso" },
  resultSurrogate: (surrogate, full, offBy, who, right, points) =>
    `Sustituto: ${surrogate} MMBtu/año. Simulación completa: ${full} MMBtu/año. ${offBy}. ${who} y ${right ? "correcto" : "incorrecto"}: ${points}.`,
  intro:
    "Un cliente hace seis preguntas. Para cada una, corre la simulación completa (lenta) o pregunta al modelo sustituto (instantáneo), y di si confías en él. Una respuesta equivocada con confianza es la que más cuesta.",
  score: (score) => `Puntaje: ${score}`,
  final: (score, best) => `Puntaje final ${score} de ${best}.`,
  debrief: (inside, outside) =>
    `Dentro de su rango de entrenamiento, el CVRMSE del sustituto es ${inside}. En las preguntas de este juego fuera del rango, es ${outside}.`,
  disclaimer:
    "Aquí la simulación completa es una fórmula de pérdida de calor de una línea y el sustituto es una recta ajustada a ella; ninguno es un modelo de investigación real. Los grados-día son una normal climática real; los demás valores son ilustrativos.",
  ui: {
    title: "¿Rápido o correcto?",
    prototypeTitle: "¿Rápido o correcto? (prototipo)",
    choosePrompt: "Elige cómo responder esta pregunta.",
    next: "Siguiente pregunta",
    again: "Jugar de nuevo",
  },
};
export const T: Strings = pick({ en, es });
