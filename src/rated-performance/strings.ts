// Every player-facing string in Rated Performance (#31): the model and both builds read text only from here.
// Numbers arrive already formatted.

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
export const T: Strings = en;
