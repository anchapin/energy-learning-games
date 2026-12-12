import { describe, expect, it } from "vitest";
import {
  allDesigns,
  changeText,
  costOf,
  debriefText,
  DEFAULT_DESIGN,
  evaluate,
  fewestUpgradesToWin,
  AIR_SEALING,
  arrowFractions,
  DATA_SOURCES_URL,
  heatLoss,
  houseViewLabel,
  GLOSSARY,
  LEVELS,
  levelById,
  parCost,
  parDesign,
  parText,
  PREDICTION_QUESTION,
  predictionText,
  stars,
  starsText,
  NEXT_STEP_QUESTION,
  nextStepBest,
  nextStepSavings,
  nextStepText,
  WALLS,
  WINDOWS,
  type Design,
} from "./model";

const d = (wall: Design["wall"], window: Design["window"], air: Design["air"]): Design => ({ wall, window, air });
const denver = levelById("denver");

describe("par (LH-10)", () => {
  it.each([
    ["atlanta", 10000, d("r7", "double", "tight")],
    ["seattle", 7500, d("r7", "double", "sealed")],
    ["denver", 11500, d("r13", "double", "sealed")],
    ["minneapolis", 17000, d("r21", "double", "tight")],
    ["fairbanks", 14000, d("r13", "double", "tight")],
  ] as const)("%s par is $%i", (id, cost, design) => {
    const level = levelById(id);
    expect(parCost(level)).toBe(cost);
    expect(parDesign(level)).toEqual(design);
    expect(evaluate(parDesign(level), level).outcome).toBe("win");
  });

  it("par is the cheapest winning design on every level", () => {
    for (const level of LEVELS) {
      const wins = allDesigns().filter((x) => evaluate(x, level).outcome === "win");
      expect(parCost(level)).toBe(Math.min(...wins.map(costOf)));
    }
  });

  it("shows the par cost as text", () => {
    expect(parText(denver)).toBe("Par for this level: $11,500");
  });
});

describe("stars (LH-10)", () => {
  it.each([
    ["F1", d("r13", "double", "sealed"), 3, "3 of 3 stars: you matched par."],
    ["F2", d("r13", "double", "tight"), 2, "2 of 3 stars: within 25% of par. Can you match par?"],
    ["F3", d("r21", "double", "sealed"), 1, "1 of 3 stars: par is $11,500. Can you win for less?"],
  ] as const)("%s", (_id, design, n, text) => {
    const r = evaluate(design, denver);
    expect(stars(r, denver)).toBe(n);
    expect(starsText(r, denver)).toBe(text);
  });

  it("gives no stars and no text while not winning", () => {
    const r = evaluate(DEFAULT_DESIGN, denver);
    expect(stars(r, denver)).toBe(0);
    expect(starsText(r, denver)).toBe("");
  });

  it.each(LEVELS.map((l) => [l.name, l] as const))("%s has a winning design in every star tier", (_n, level) => {
    const tiers = new Set(allDesigns().map((x) => stars(evaluate(x, level), level)));
    expect([1, 2, 3].every((t) => tiers.has(t as 1 | 2 | 3))).toBe(true);
  });
});

describe("change text (LH-11)", () => {
  it("prompts at the start of a level", () => {
    expect(changeText(null, DEFAULT_DESIGN, denver)).toBe("Change one option to see what it costs per MMBtu/yr saved.");
  });

  it("F4: an upgrade shows extra cost, saving and dollars per MMBtu/yr", () => {
    expect(changeText(DEFAULT_DESIGN, d("r13", "single", "leaky"), denver)).toBe(
      "R-13 walls: $4,000 more, saves 14.2 MMBtu/yr: $282 per MMBtu/yr saved.",
    );
  });

  it("an upgrade from one upgrade to a better one uses the difference", () => {
    // windows 21.1 -> 10.6 in Denver; $11,000 - $6,000
    expect(changeText(d("r7", "double", "leaky"), d("r7", "triple", "leaky"), denver)).toBe(
      "Triple pane windows: $5,000 more, saves 10.5 MMBtu/yr: $476 per MMBtu/yr saved.",
    );
  });

  it("a downgrade shows money saved and load added", () => {
    expect(changeText(d("r13", "single", "leaky"), DEFAULT_DESIGN, denver)).toBe(
      "R-7 (existing) walls: saves $4,000, adds 14.2 MMBtu/yr.",
    );
  });

  it("a change with no load difference says so", () => {
    expect(changeText(DEFAULT_DESIGN, DEFAULT_DESIGN, denver)).toBe("R-7 (existing) walls: no change in heating load.");
  });

  it("names air sealing changes clearly", () => {
    expect(changeText(DEFAULT_DESIGN, d("r7", "single", "sealed"), denver)).toMatch(/^Sealed, 0\.5 ACH air sealing: \$1,500 more, saves 20\.2 MMBtu\/yr: \$74 per MMBtu\/yr saved\.$/);
  });
});

// Existing house, per level: largest path (value of total), from the raw formula.
const START = {
  atlanta: "windows (18.2 of 49.3",
  seattle: "windows (31.5 of 85.2",
  denver: "windows (42.2 of 114.2",
  minneapolis: "windows (53.3 of 144.2",
  fairbanks: "windows (96.6 of 261.5",
} as const;

const PAR_WORDS = {
  atlanta: "R-7 (existing) walls, double pane windows and tight, 0.25 ACH air sealing",
  seattle: "R-7 (existing) walls, double pane windows and sealed, 0.5 ACH air sealing",
  denver: "R-13 walls, double pane windows and sealed, 0.5 ACH air sealing",
  minneapolis: "R-21 walls, double pane windows and tight, 0.25 ACH air sealing",
  fairbanks: "R-13 walls, double pane windows and tight, 0.25 ACH air sealing",
} as const;

describe("debrief (LH-12)", () => {
  it("is empty before a win", () => {
    expect(debriefText(DEFAULT_DESIGN, denver)).toBe("");
  });

  it("F1 at par names the largest remaining path and says the player found par", () => {
    expect(debriefText(d("r13", "double", "sealed"), denver)).toBe(
      "Debrief: the existing house in Denver loses the most heat through windows (42.2 of 114.2 MMBtu/yr). Your biggest remaining heat loss is windows (21.1 MMBtu/yr). The cheapest winning design here is R-13 walls, double pane windows and sealed, 0.5 ACH air sealing, for $11,500. You found it.",
    );
  });

  it.each([
    ["atlanta", "walls (13.6 MMBtu/yr)", "$10,000"],
    ["seattle", "walls (23.5 MMBtu/yr)", "$7,500"],
    ["denver", "windows (21.1 MMBtu/yr)", "$11,500"],
    ["minneapolis", "windows (26.6 MMBtu/yr)", "$17,000"],
    ["fairbanks", "windows (48.3 MMBtu/yr)", "$14,000"],
  ] as const)("%s: at par, the debrief names %s and par %s", (id, biggest, cost) => {
    const level = levelById(id);
    const text = debriefText(parDesign(level), level);
    expect(text).toContain(`Your biggest remaining heat loss is ${biggest}.`);
    expect(text).toContain(`the existing house in ${level.name} loses the most heat through ${START[id]} MMBtu/yr).`);
    expect(text).toContain(`The cheapest winning design here is ${PAR_WORDS[id]}, for ${cost}. You found it.`);
    for (const d of allDesigns().filter((x) => evaluate(x, level).outcome !== "win")) expect(debriefText(d, level)).toBe("");
  });

  it("F2 above par points to the cheaper design", () => {
    expect(debriefText(d("r13", "double", "tight"), denver)).toBe(
      "Debrief: the existing house in Denver loses the most heat through windows (42.2 of 114.2 MMBtu/yr). Your biggest remaining heat loss is windows (21.1 MMBtu/yr). The cheapest winning design here is R-13 walls, double pane windows and sealed, 0.5 ACH air sealing, for $11,500.",
    );
  });
});

describe("predict first (LH-13)", () => {
  it.each([
    ["atlanta", 2],
    ["seattle", 2],
    ["denver", 2],
    ["minneapolis", 3],
    ["fairbanks", 3],
  ] as const)("%s: fewest upgrades to win is %i", (id, n) => {
    expect(fewestUpgradesToWin(levelById(id))).toBe(n);
  });

  it("the answer differs between levels", () => {
    expect(new Set(LEVELS.map(fewestUpgradesToWin)).size).toBeGreaterThan(1);
  });

  it("gives right and wrong feedback with the answer", () => {
    expect(PREDICTION_QUESTION).toBe("Predict: what is the fewest upgrades that can hit the target here?");
    expect(predictionText(denver, 2)).toBe("Right: 2 upgrades is the fewest that can win in Denver.");
    expect(predictionText(denver, 1)).toBe("Not quite: the fewest that can win in Denver is 2 upgrades.");
  });
});

describe("data sources (LH-16)", () => {
  it("links to the cited climate data in the spec", () => {
    expect(DATA_SOURCES_URL).toBe("https://github.com/anchapin/energy-learning-games/blob/main/specs/leaky-house.md#levels");
  });
});

describe("glossary (LH-14)", () => {
  it("explains each term used on screen", () => {
    for (const term of ["R-value", "U-value", "ACH", "MMBtu", "Heating degree-days"]) {
      expect(GLOSSARY.some((g) => g.startsWith(`${term}:`)), term).toBe(true);
    }
  });
});

describe("predict the next upgrade (LH-15, #7)", () => {
  it("gives each path's one-step saving from the current design", () => {
    expect(nextStepSavings(DEFAULT_DESIGN, denver)).toEqual({ walls: 14.2, windows: 21.1, air: 20.2 });
    expect(nextStepSavings(d("r21", "double", "tight"), denver)).toEqual({ windows: 10.5 });
    expect(nextStepSavings(d("r21", "triple", "tight"), denver)).toEqual({});
  });

  it.each([
    ["atlanta", "windows"],
    ["seattle", "windows"],
    ["denver", "windows"],
    ["minneapolis", "windows"],
    ["fairbanks", "windows"],
  ] as const)("%s: from the start, one step on %s saves most", (id, path) => {
    const s = nextStepSavings(DEFAULT_DESIGN, levelById(id));
    expect(Object.entries(s).sort((a, b) => b[1] - a[1])[0]![0]).toBe(path);
  });

  it("nextStepBest names the path that saves most, or null at the best design", () => {
    expect(nextStepBest(DEFAULT_DESIGN, denver)).toBe("windows");
    expect(nextStepBest(d("r7", "double", "leaky"), denver)).toBe("air");
    expect(nextStepBest(d("r21", "triple", "tight"), denver)).toBeNull();
  });

  it("the answer changes as the player upgrades", () => {
    expect(nextStepText(d("r7", "double", "leaky"), denver, "air")).toBe(
      "Right: one step up on air leaks saves the most: 20.2 MMBtu/yr (walls 14.2, windows 10.5).",
    );
  });

  it("reveals right and wrong answers with every saving", () => {
    expect(NEXT_STEP_QUESTION).toBe("Predict before your next upgrade: one step up on which path shrinks its heat loss most?");
    expect(nextStepText(DEFAULT_DESIGN, denver, "windows")).toBe(
      "Right: one step up on windows saves the most: 21.1 MMBtu/yr (walls 14.2, air leaks 20.2).",
    );
    expect(nextStepText(DEFAULT_DESIGN, denver, "walls")).toBe(
      "Not quite: one step up on windows saves the most: 21.1 MMBtu/yr (walls 14.2, air leaks 20.2).",
    );
    expect(nextStepText(d("r21", "double", "tight"), denver, "walls")).toBe(
      "Not quite: walls are already at their best option. One step up on windows saves the most: 10.5 MMBtu/yr.",
    );
    expect(nextStepText(d("r21", "triple", "tight"), denver, null)).toBe("Every path is at its best option.");
  });
});

describe("next-step answer is unique", () => {
  it("no two paths tie for the largest one-step saving, on any design and level", () => {
    for (const level of LEVELS) {
      for (const x of allDesigns()) {
        const v = Object.values(nextStepSavings(x, level));
        if (v.length) expect(v.filter((s) => s === Math.max(...v)), `${level.id} ${JSON.stringify(x)}`).toHaveLength(1);
      }
    }
  });
});

describe("house view (LH-17, #13)", () => {
  it("sizes each arrow by its path relative to the existing house's largest path", () => {
    const f = arrowFractions(heatLoss(DEFAULT_DESIGN, denver.hdd), denver);
    expect(f.windows).toBe(1);
    expect(f.walls).toBeCloseTo(31.5 / 42.2, 10);
    expect(f.air).toBeCloseTo(40.5 / 42.2, 10);
  });

  it("arrows shrink with upgrades and stay within the maximum, on every design and level", () => {
    for (const level of LEVELS) {
      const start = arrowFractions(heatLoss(DEFAULT_DESIGN, level.hdd), level);
      for (const x of allDesigns()) {
        const f = arrowFractions(heatLoss(x, level.hdd), level);
        for (const k of ["walls", "windows", "air"] as const) {
          expect(f[k]).toBeGreaterThan(0);
          expect(f[k]).toBeLessThanOrEqual(start[k]!);
          expect(f[k]).toBeLessThanOrEqual(1);
        }
      }
    }
  });

  it("upgrading a path strictly shortens that path's arrow, on every design and level", () => {
    const paths = [["wall", WALLS, "walls"], ["window", WINDOWS, "windows"], ["air", AIR_SEALING, "air"]] as const;
    for (const level of LEVELS) {
      for (const x of allDesigns()) {
        for (const [key, opts, lossKey] of paths) {
          const i = opts.findIndex((o) => o.id === x[key]);
          if (i === opts.length - 1) continue;
          const up = { ...x, [key]: opts[i + 1]!.id } as Design;
          expect(arrowFractions(heatLoss(up, level.hdd), level)[lossKey]!).toBeLessThan(arrowFractions(heatLoss(x, level.hdd), level)[lossKey]!);
        }
      }
    }
  });

  it("names the drawing with the same numbers as the breakdown", () => {
    expect(houseViewLabel(heatLoss(DEFAULT_DESIGN, denver.hdd))).toBe(
      "House view: heat-loss arrows. Walls 31.5, windows 42.2, air leaks 40.5 MMBtu/yr.",
    );
  });
});
