import { describe, expect, it } from "vitest";
import {
  allDesigns,
  changeText,
  costOf,
  debriefText,
  DEFAULT_DESIGN,
  evaluate,
  fewestUpgradesToWin,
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

describe("debrief (LH-12)", () => {
  it("is empty before a win", () => {
    expect(debriefText(DEFAULT_DESIGN, denver)).toBe("");
  });

  it("F1 at par names the largest remaining path and says the player found par", () => {
    expect(debriefText(d("r13", "double", "sealed"), denver)).toBe(
      "Debrief: your biggest remaining heat loss is windows (21.1 MMBtu/yr). The cheapest winning design here is R-13 walls, double pane windows and sealed, 0.5 ACH air sealing, for $11,500. You found it.",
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
    expect(text).toContain(`your biggest remaining heat loss is ${biggest}.`);
    expect(text).toContain(`for ${cost}. You found it.`);
    for (const d of allDesigns().filter((x) => evaluate(x, level).outcome !== "win")) expect(debriefText(d, level)).toBe("");
  });

  it("F2 above par points to the cheaper design", () => {
    expect(debriefText(d("r13", "double", "tight"), denver)).toBe(
      "Debrief: your biggest remaining heat loss is windows (21.1 MMBtu/yr). The cheapest winning design here is R-13 walls, double pane windows and sealed, 0.5 ACH air sealing, for $11,500.",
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

describe("glossary (LH-14)", () => {
  it("explains each term used on screen", () => {
    for (const term of ["R-value", "U-value", "ACH", "MMBtu", "Heating degree-days"]) {
      expect(GLOSSARY.some((g) => g.startsWith(`${term}:`)), term).toBe(true);
    }
  });
});
