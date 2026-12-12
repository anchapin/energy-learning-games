// Every player-facing string in Fast or Right? (#31): the model and both builds read text only from here.
// Numbers arrive already formatted.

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
export const T: Strings = en;
