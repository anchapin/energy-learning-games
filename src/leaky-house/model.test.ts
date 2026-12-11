import { describe, expect, it } from "vitest";
import normals from "../../data/noaa-normals-1991-2020.json";
import {
  AIR_SEALING,
  allDesigns,
  breakdownLines,
  costOf,
  DISCLAIMER,
  DEFAULT_DESIGN,
  evaluate,
  heatLoss,
  LEVELS,
  levelById,
  outcomeText,
  WALLS,
  WINDOWS,
  type Design,
} from "./model";

const design = (wall: Design["wall"], window: Design["window"], air: Design["air"]): Design => ({ wall, window, air });
const denver = levelById("denver");

describe("options (spec: Options table)", () => {
  it("has three options per path, cheapest first", () => {
    for (const path of [WALLS, WINDOWS, AIR_SEALING]) {
      expect(path).toHaveLength(3);
      expect(path[0]!.cost).toBe(0);
      expect(path.map((o) => o.cost)).toEqual([...path.map((o) => o.cost)].sort((a, b) => a - b));
    }
  });
});

describe("heatLoss (spec: Model)", () => {
  it("computes UA × HDD × 24 / 1e6 per path, rounded to 0.1, for the existing house in Denver", () => {
    const loss = heatLoss(DEFAULT_DESIGN, denver.hdd);
    // UA: walls 1600×0.14=224, windows 300×1.0=300, air 0.018×16000×1.0=288
    expect(denver.hdd).toBe(5862.0);
    expect(loss.walls).toBe(31.5); // 224 × 5862 × 24 / 1e6 = 31.51
    expect(loss.windows).toBe(42.2); // 42.21
    expect(loss.air).toBe(40.5); // 40.52
    expect(loss.total).toBe(114.2); // sum of shown parts
  });

  it("scales linearly with degree-days", () => {
    const d = design("r13", "double", "tight");
    expect(Math.abs(heatLoss(d, 2 * denver.hdd).total - 2 * heatLoss(d, denver.hdd).total)).toBeLessThanOrEqual(0.3);
  });

  it("never increases when any single path is upgraded", () => {
    for (const d of allDesigns()) {
      const base = heatLoss(d, denver.hdd).total;
      for (const [key, opts] of [["wall", WALLS], ["window", WINDOWS], ["air", AIR_SEALING]] as const) {
        const i = opts.findIndex((o) => o.id === d[key]);
        if (i < opts.length - 1) {
          expect(heatLoss({ ...d, [key]: opts[i + 1]!.id }, denver.hdd).total).toBeLessThan(base);
        }
      }
    }
  });
});

describe("costOf", () => {
  it("sums option costs", () => {
    expect(costOf(design("r21", "triple", "sealed"))).toBe(19500);
    expect(costOf(DEFAULT_DESIGN)).toBe(0);
  });

  it("rejects unknown option ids", () => {
    // @ts-expect-error: invalid ids are a type error; runtime still guards untyped callers
    expect(() => costOf(design("r99", "single", "leaky"))).toThrow(/unknown wall option/i);
  });
});

describe("evaluate (LH-4)", () => {
  it("is over budget before anything else, even when the target is met", () => {
    const r = evaluate(design("r21", "triple", "tight"), denver);
    expect(r.loss.total).toBeLessThanOrEqual(denver.target);
    expect(r.outcome).toBe("over-budget");
  });

  it("is too leaky when affordable but above target", () => {
    expect(evaluate(DEFAULT_DESIGN, denver).outcome).toBe("too-leaky");
  });

  it("wins when affordable and at or below target", () => {
    expect(evaluate(design("r13", "double", "tight"), denver).outcome).toBe("win");
  });
});

describe("acceptance scenarios (spec: S1–S6)", () => {
  const cases: [string, Design, string, string, number?][] = [
    ["S1", DEFAULT_DESIGN, "denver", "too-leaky", undefined],
    ["S2", design("r13", "double", "tight"), "denver", "win", 14000],
    ["S3", design("r21", "triple", "sealed"), "denver", "over-budget", 19500],
    ["S4", design("r13", "double", "tight"), "minneapolis", "too-leaky", undefined],
    ["S5", design("r7", "double", "tight"), "atlanta", "win", 10000],
    ["S6", design("r13", "triple", "tight"), "minneapolis", "win", 19000],
  ];
  const totals: Record<string, string> = { S1: "114.2", S2: "48.5", S4: "61.3", S5: "27.1", S6: "48.0" };
  it.each(cases)("%s", (id, d, levelId, outcome, cost) => {
    const r = evaluate(d, levelById(levelId));
    expect(r.outcome).toBe(outcome);
    if (cost !== undefined) expect(r.cost).toBe(cost);
    if (totals[id]) expect(r.loss.total.toFixed(1)).toBe(totals[id]);
  });
});

describe("level design (LH-2, LH-5)", () => {
  it.each(LEVELS.map((l) => [l.name, l] as const))("%s: starting design loses", (_n, level) => {
    expect(evaluate(DEFAULT_DESIGN, level).outcome).not.toBe("win");
  });

  it.each(LEVELS.map((l) => [l.name, l] as const))("%s: has a winning design", (_n, level) => {
    expect(allDesigns().some((d) => evaluate(d, level).outcome === "win")).toBe(true);
  });

  it.each(LEVELS.map((l) => [l.name, l] as const))("%s: an affordable design still loses", (_n, level) => {
    expect(allDesigns().some((d) => evaluate(d, level).outcome === "too-leaky")).toBe(true);
  });

  it("allDesigns enumerates every combination once", () => {
    const keys = allDesigns().map((d) => `${d.wall}/${d.window}/${d.air}`);
    expect(new Set(keys).size).toBe(27);
  });
});

describe("outcomeText (LH-4, LH-8)", () => {
  it("states outcome, total, target, cost and budget in one sentence", () => {
    const text = outcomeText(evaluate(design("r13", "double", "tight"), denver), denver);
    expect(text).toBe("Target met! Heating load 48.5 MMBtu/yr (target 60). Cost $14,000 of $15,000 budget.");
  });

  it("names the failure", () => {
    expect(outcomeText(evaluate(DEFAULT_DESIGN, denver), denver)).toMatch(/^Still too leaky\. Heating load 114\.2/);
    expect(outcomeText(evaluate(design("r21", "triple", "sealed"), denver), denver)).toMatch(/^Over budget\./);
  });
});

describe("levelById", () => {
  it("throws on an unknown level", () => {
    expect(() => levelById("mars")).toThrow(/unknown level/i);
  });
});

describe("shared data is read-only (LH-8)", () => {
  it("rejects changes to levels, options and the default design", () => {
    expect(() => ((levelById("denver") as { target: number }).target = 999)).toThrow(TypeError);
    expect(() => ((WALLS[0] as { cost: number }).cost = 1)).toThrow(TypeError);
    expect(() => (LEVELS as unknown as unknown[]).push({})).toThrow(TypeError);
    expect(() => ((DEFAULT_DESIGN as { wall: string }).wall = "r21")).toThrow(TypeError);
    expect(evaluate(DEFAULT_DESIGN, levelById("denver")).outcome).toBe("too-leaky");
  });
});

describe("breakdownLines (LH-3, LH-8)", () => {
  it("gives each path and the total as text with units", () => {
    expect(breakdownLines(heatLoss(DEFAULT_DESIGN, levelById("denver").hdd))).toEqual([
      "Walls: 31.5 MMBtu/yr",
      "Windows: 42.2 MMBtu/yr",
      "Air leaks: 40.5 MMBtu/yr",
      "Total: 114.2 MMBtu/yr",
    ]);
  });
});

describe("displayed numbers add up (LH-3)", () => {
  it("the shown path values sum exactly to the shown total, for every design and level", () => {
    for (const level of LEVELS) {
      for (const d of allDesigns()) {
        const [w, g, a, t] = breakdownLines(heatLoss(d, level.hdd)).map((l) => Number(l.match(/[\d.]+/)![0]));
        expect(Math.round((w! + g! + a!) * 10)).toBe(Math.round(t! * 10));
      }
    }
  });
});

describe("puzzle depth (ROADMAP.md baseline)", () => {
  it.each([
    ["atlanta", 5, 10000],
    ["seattle", 4, 7500],
    ["denver", 4, 11500],
    ["minneapolis", 4, 17000],
    ["fairbanks", 4, 14000],
  ] as const)("%s has %i winning designs; the cheapest costs $%i", (id, wins, cheapest) => {
    const level = levelById(id);
    const winning = allDesigns().filter((d) => evaluate(d, level).outcome === "win");
    expect(winning).toHaveLength(wins);
    expect(Math.min(...winning.map(costOf))).toBe(cheapest);
  });
});

describe("climate data (spec: Levels, L9)", () => {
  it("uses the NOAA 1991-2020 heating degree-day normal for every level, from the committed data file", () => {
    const byLevel = Object.fromEntries(normals.stations.map((st) => [st.level, st]));
    expect(LEVELS.map((l) => l.id)).toEqual(["atlanta", "seattle", "denver", "minneapolis", "fairbanks"]);
    for (const level of LEVELS) {
      expect(byLevel[level.id], level.id).toBeDefined();
      expect(level.hdd).toBe(byLevel[level.id]!.hdd65);
      expect(level.station).toBe(byLevel[level.id]!.station);
    }
  });
});

describe("no organization names on screen (PLAN.md anti-criteria)", () => {
  it("the disclaimer names no organization", () => {
    expect(DISCLAIMER).not.toMatch(/NOAA|NCEI|ASHRAE|USGBC|LEED|DOE/);
  });
});
