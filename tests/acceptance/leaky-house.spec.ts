// Acceptance suite for specs/leaky-house.md. Every build must pass it through its driver.
import { expect, test, type Page } from "@playwright/test";
import { clickAt, keyboardPress, expectOptInFits, optInAndDownload, rightMarginInk, narrowViewport, expectControlsOnScreen } from "./kit";
import {
  AIR_SEALING,
  DATA_SOURCES_URL,
  MONEY_SOURCES_URL,
  GLOSSARY,
  MORE_TERMS,
  NEXT_STEP_QUESTION,
  PREDICTION_QUESTION,
  breakdownLines,
  DEFAULT_DESIGN,
  DISCLAIMER,
  evaluate,
  heatLoss,
  LEVELS,
  levelById,
  outcomeText,
  WALLS,
  WINDOWS,
  type Design,
  type LevelId,
} from "../../src/leaky-house/model";

type Driver = {
  name: string;
  path: string;
  /** Select a radio by accessible name using the keyboard only. */
  keyboardChoose(page: Page, label: string): Promise<void>;
  /** Select a radio by accessible name with a real pointer click where it is drawn. */
  pointerChoose(page: Page, label: string): Promise<void>;
  /** Press a button by accessible name with a real pointer click where it is drawn. */
  pointerPress(page: Page, label: string): Promise<void>;
};

const radio = (page: Page, name: string) => page.getByRole("radio", { name, exact: true });

/** Real keyboard navigation: Tab until focus is inside the option's group, then arrow keys until it is checked. */
const keyboardChoose = async (page: Page, label: string) => {
  const target = radio(page, label);
  const group = page.getByRole("radiogroup").filter({ has: target });
  for (let i = 0; !(await group.evaluate((g) => g.contains(document.activeElement))); i++) {
    if (i > 30) throw new Error(`Tab never reached the group holding "${label}"`);
    await page.keyboard.press("Tab");
  }
  for (let i = 0; !(await target.isChecked()); i++) {
    if (i > 9) throw new Error(`Arrow keys never checked "${label}"`); // the Level group has nine options
    await page.keyboard.press("ArrowDown");
  }
};

export const DRIVERS: Driver[] = [
  {
    name: "prototype",
    path: "prototype/leaky-house/",
    keyboardChoose,
    pointerChoose: async (page, label) => {
      await page.getByText(label, { exact: true }).scrollIntoViewIfNeeded();
      const box = await page.getByText(label, { exact: true }).boundingBox();
      if (!box) throw new Error(`no visible label: ${label}`);
      await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    },
    pointerPress: async (page, label) => {
      await page.getByRole("button", { name: label, exact: true }).scrollIntoViewIfNeeded();
      const box = await page.getByRole("button", { name: label, exact: true }).boundingBox();
      if (!box) throw new Error(`no visible button: ${label}`);
      await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    },
  },
  {
    name: "scenerystack",
    path: "sim/leaky-house/",
    keyboardChoose,
    pointerChoose: async (page, label) => {
      // The sim draws to a canvas; it exposes where each option is drawn so a real click can land there.
      await clickAt(page, "radio", label);
    },
    pointerPress: async (page, label) => {
      await clickAt(page, "button", label);
    },
  },
];

const GROUPS = [
  ["Level", LEVELS.map((l) => l.name)],
  ["Walls", WALLS.map((o) => o.label)],
  ["Windows", WINDOWS.map((o) => o.label)],
  ["Air sealing", AIR_SEALING.map((o) => o.label)],
] as const;

const labelsFor = (levelId: LevelId, d: Design) => [
  levelById(levelId).name,
  WALLS.find((o) => o.id === d.wall)!.label,
  WINDOWS.find((o) => o.id === d.window)!.label,
  AIR_SEALING.find((o) => o.id === d.air)!.label,
];

const expectShows = async (page: Page, levelId: LevelId, d: Design) => {
  const level = levelById(levelId);
  await expect(page.getByRole("status")).toHaveText(outcomeText(evaluate(d, level), level));
  for (const line of breakdownLines(heatLoss(d, level.hdd))) {
    await expect(page.getByText(line, { exact: true })).toHaveCount(1);
  }
};

const SCENARIOS: [string, LevelId, Design][] = [
  ["S1", "denver", DEFAULT_DESIGN],
  ["S2", "denver", { wall: "r13", window: "double", air: "tight" }],
  ["S3", "denver", { wall: "r21", window: "triple", air: "sealed" }],
  ["S4", "minneapolis", { wall: "r13", window: "double", air: "tight" }],
  ["S5", "atlanta", { wall: "r7", window: "double", air: "tight" }],
  ["S6", "minneapolis", { wall: "r13", window: "triple", air: "tight" }],
];

// Independent oracle: the status text the spec expects, written out rather than computed.
const EXPECTED_STATUS: Record<string, string> = {
  S1: "Still too leaky. Heating load 114.2 MMBtu/yr (target 60). Cost $0 of $15,000 budget.",
  S2: "Target met! Heating load 48.5 MMBtu/yr (target 60). Cost $14,000 of $15,000 budget.",
  S3: "Over budget. Heating load 41.7 MMBtu/yr (target 60). Cost $19,500 of $15,000 budget.",
  S4: "Still too leaky. Heating load 61.3 MMBtu/yr (target 60). Cost $14,000 of $22,000 budget.",
  S5: "Target met! Heating load 27.1 MMBtu/yr (target 30). Cost $10,000 of $14,000 budget.",
  S6: "Target met! Heating load 48.0 MMBtu/yr (target 60). Cost $19,000 of $22,000 budget.",
};

// Progression scenarios (spec P1-P4, LH-21), written out from the independent oracle.
const PROGRESSION_STATUS = {
  P1: "Still too leaky. Heating load 158.4 MMBtu/yr (target 67). Cost $0 of $21,000 budget.",
  P2: "Target met! Heating load 67.0 MMBtu/yr (target 67). Cost $16,500 of $21,000 budget.",
  P3: "Still too leaky. Heating load 142.4 MMBtu/yr (target 102). Cost $0 of $9,500 budget.",
  P4: "Target met! Heating load 101.9 MMBtu/yr (target 102). Cost $7,000 of $9,500 budget.",
  P5: "Still too leaky. Heating and cooling load 98.1 MMBtu/yr (heating 54.2, cooling 43.9; target 55). Cost $0 of $14,500 budget.",
  P6: "Target met! Heating and cooling load 54.7 MMBtu/yr (heating 30.2, cooling 24.5; target 55). Cost $11,500 of $14,500 budget.",
  P7: "Still uses too much energy. Electricity use 150.6 MMBtu/yr (target 54); load: heating 142.4, cooling 20.6 MMBtu/yr. Cost $0 of $13,500 budget.",
  P8: "Target met! Electricity use 53.9 MMBtu/yr (target 54); load: heating 122.2, cooling 17.6 MMBtu/yr. Cost $10,500 of $13,500 budget.",
};

for (const driver of DRIVERS) {
  test.describe(driver.name, () => {
    let errors: string[] = [];
    test.beforeEach(async ({ page }) => {
      await page.addInitScript(() => {
        // Count cue notes that actually play: oscillator starts, and gains connected to the speakers.
        const w = window as unknown as { __started: number; __toSpeakers: number };
        w.__started = 0;
        w.__toSpeakers = 0;
        const start = OscillatorNode.prototype.start;
        OscillatorNode.prototype.start = function (this: OscillatorNode, when?: number) {
          w.__started++;
          return start.call(this, when);
        };
        const connect = AudioNode.prototype.connect as (this: AudioNode, ...a: unknown[]) => unknown;
        AudioNode.prototype.connect = function (this: AudioNode, ...args: unknown[]) {
          if (args[0] === this.context.destination) w.__toSpeakers++;
          return connect.apply(this, args);
        } as typeof AudioNode.prototype.connect;
      });
      errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      await page.goto(driver.path);
      await expect(page.getByRole("status")).not.toBeEmpty();
      expect(errors).toEqual([]);
    });
    // A script error mid-test can leave the page stale in ways a later assertion misreads; fail on it directly.
    test.afterEach(() => expect(errors, "page errors during the test").toEqual([]));

    test("LH-1 four labelled radio groups with the model's options", async ({ page }) => {
      for (const [group, labels] of GROUPS) {
        const g = page.getByRole("radiogroup", { name: group });
        await expect(g).toHaveCount(1);
        for (const label of labels) await expect(g.getByRole("radio", { name: label, exact: true })).toHaveCount(1);
      }
    });

    test("LH-2 opens on Denver with the existing house, which loses", async ({ page }) => {
      for (const label of labelsFor("denver", DEFAULT_DESIGN)) await expect(radio(page, label)).toBeChecked();
      await expectShows(page, "denver", DEFAULT_DESIGN);
      await expect(page.getByRole("status")).toContainText("Still too leaky.");
    });

    test("LH-2 switching level resets to the existing house", async ({ page }) => {
      await driver.keyboardChoose(page, "R-13");
      await driver.keyboardChoose(page, "Atlanta");
      for (const label of labelsFor("atlanta", DEFAULT_DESIGN)) await expect(radio(page, label)).toBeChecked();
      await expectShows(page, "atlanta", DEFAULT_DESIGN);
    });

    for (const [id, levelId, d] of SCENARIOS) {
      test(`LH-3 LH-4 LH-6 ${id} by keyboard`, async ({ page }) => {
        for (const label of labelsFor(levelId, d)) await driver.keyboardChoose(page, label);
        await expectShows(page, levelId, d);
        await expect(page.getByRole("status")).toHaveText(EXPECTED_STATUS[id]!);
      });
    }

    test("LH-6 S6 by pointer, including the level", async ({ page }) => {
      const d: Design = { wall: "r13", window: "triple", air: "tight" };
      for (const label of labelsFor("minneapolis", d)) await driver.pointerChoose(page, label);
      await expectShows(page, "minneapolis", d);
      await expect(page.getByRole("status")).toHaveText(EXPECTED_STATUS.S6!);
    });

    test("LH-9 fits a 360px-wide screen and still plays by pointer", async ({ page }) => {
      await narrowViewport(page);
            expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
      const d: Design = { wall: "r13", window: "triple", air: "tight" };
      for (const label of labelsFor("minneapolis", d)) await driver.pointerChoose(page, label);
      await expect(page.getByRole("status")).toHaveText(EXPECTED_STATUS.S6!);
      await expectOptInFits(page); // drawn label present, nothing clipped at the right edge
    });

    test("LH-10 shows par and awards stars by tier (F1-F3)", async ({ page }) => {
      await expect(page.getByText("Par for this level: $11,500", { exact: true })).toHaveCount(1);
      const tiers: [string[], string][] = [
        [["R-13", "Double pane", "Sealed, 0.5 ACH"], "3 of 3 stars: you matched par."],
        [["Tight, 0.25 ACH"], "2 of 3 stars: within 25% of par. Can you match par?"],
        [["R-21", "Sealed, 0.5 ACH"], "1 of 3 stars: par is $11,500. Can you win for less?"],
      ];
      for (const [labels, text] of tiers) {
        for (const label of labels) await driver.keyboardChoose(page, label);
        await expect(page.getByText(text, { exact: true })).toHaveCount(1);
      }
      await driver.keyboardChoose(page, "Atlanta");
      await expect(page.getByText("Par for this level: $10,000", { exact: true })).toHaveCount(1);
      await expect(page.getByText(/of 3 stars/)).toHaveCount(0);
    });

    test("LH-11 explains the cost per MMBtu/yr of each change (F4)", async ({ page }) => {
      const start = "Change one option to see what it costs per MMBtu/yr saved.";
      await expect(page.getByText(start, { exact: true })).toHaveCount(1);
      await driver.keyboardChoose(page, "R-13");
      await expect(page.getByText("R-13 walls: $4,000 more, saves 14.2 MMBtu/yr: $282 per MMBtu/yr saved.", { exact: true })).toHaveCount(1);
      await page.keyboard.press("ArrowUp"); // focus is on R-13; one step back is R-7
      await expect(page.getByText("R-7 (existing) walls: saves $4,000, adds 14.2 MMBtu/yr.", { exact: true })).toHaveCount(1);
      await driver.keyboardChoose(page, "Seattle");
      await expect(page.getByText(start, { exact: true })).toHaveCount(1);
    });

    test("LH-12 debrief appears only after a win (F1)", async ({ page }) => {
      await expect(page.getByText(/^Debrief:/)).toHaveCount(0);
      for (const label of ["R-13", "Double pane", "Sealed, 0.5 ACH"]) await driver.keyboardChoose(page, label);
      await expect(
        page.getByText(
          "Debrief: the existing house in Denver loses the most heat through windows (42.2 of 114.2 MMBtu/yr). Your biggest remaining heat loss is windows (21.1 MMBtu/yr). The cheapest winning design here is R-13 walls, double pane windows and sealed, 0.5 ACH air sealing, for $11,500. You found it.",
          { exact: true },
        ),
      ).toHaveCount(1);
    });

    test("LH-13 predict first, by keyboard and pointer, cleared on level switch", async ({ page }) => {
      await expect(page.getByText(PREDICTION_QUESTION, { exact: true })).toHaveCount(1);
      await keyboardPress(page, "2 upgrades");
      await expect(page.getByText("Right: 2 upgrades is the fewest that can win in Denver.", { exact: true })).toHaveCount(1);
      await driver.keyboardChoose(page, "Minneapolis");
      await expect(page.getByText(/^(Right|Not quite):/)).toHaveCount(0);
      await driver.pointerPress(page, "2 upgrades");
      await expect(page.getByText("Not quite: the fewest that can win in Minneapolis is 3 upgrades.", { exact: true })).toHaveCount(1);
    });

    test("LH-15 predict the next upgrade, re-asked after each change, by keyboard and pointer", async ({ page }) => {
      await expect(page.getByText(NEXT_STEP_QUESTION, { exact: true })).toHaveCount(1);
      await keyboardPress(page, "Walls");
      await expect(page.getByText("Not quite: one step up on windows saves the most: 21.1 MMBtu/yr (walls 14.2, air leaks 20.2).", { exact: true })).toHaveCount(1);
      await driver.keyboardChoose(page, "Double pane");
      await expect(page.getByText(/^(Right|Not quite): one step/)).toHaveCount(0);
      await driver.pointerPress(page, "Air leaks");
      await expect(page.getByText("Right: one step up on air leaks saves the most: 20.2 MMBtu/yr (walls 14.2, windows 10.5).", { exact: true })).toHaveCount(1);
      for (const label of ["R-21", "Triple pane", "Tight, 0.25 ACH"]) await driver.keyboardChoose(page, label);
      await expect(page.getByText("Every path is at its best option.", { exact: true })).toHaveCount(1);
      await expect(page.getByRole("button", { name: "Walls", exact: true })).toHaveCount(0);
    });

    test("LH-14 explains the terms", async ({ page }) => {
      for (const line of [...GLOSSARY, ...MORE_TERMS]) await expect(page.getByText(line, { exact: true })).toHaveCount(1);
    });

    test("ships no test hook (L13)", async ({ page }) => {
      expect(await page.evaluate(() => "leakyHouse" in window)).toBe(false);
    });

    test("LH-16 links to the data sources", async ({ page }) => {
      const link = page.getByRole("link", { name: "Data sources", exact: true });
      await expect(link).toHaveAttribute("href", DATA_SOURCES_URL);
      expect(await link.evaluate((l) => l === document.activeElement)).toBe(false); // so Tab, not page load, focuses it
      for (let i = 0; !(await link.evaluate((l) => l === document.activeElement)); i++) {
        if (i > 60) throw new Error("Tab never reached the Data sources link");
        await page.keyboard.press("Tab");
      }
    });

    test("LH-17 house view names the arrows' numbers and updates with upgrades", async ({ page }) => {
      const house = page.getByRole("img", { name: /^House view:/ });
      await expect(house).toHaveAccessibleName("House view: heat-loss arrows. Walls 31.5, windows 42.2, air leaks 40.5 MMBtu/yr.");
      await driver.keyboardChoose(page, "Double pane");
      await expect(house).toHaveAccessibleName("House view: heat-loss arrows. Walls 31.5, windows 21.1, air leaks 40.5 MMBtu/yr.");
    });

    test("LH-18 every changing line is a polite live region", async ({ page }) => {
      // Regions exist (and are in the accessibility tree) before any text arrives, so the first text is announced.
      const regions = page.locator('[aria-live="polite"]');
      expect(await regions.count()).toBeGreaterThanOrEqual(6);
      for (const r of await regions.all()) expect(await r.evaluate((e) => e.checkVisibility())).toBe(true);
      const live = async (text: string | RegExp) => {
        const el = page.getByText(text, typeof text === "string" ? { exact: true } : undefined);
        await expect(el).toHaveCount(1);
        await expect(el).toHaveAttribute("aria-live", "polite");
      };
      await live("Change one option to see what it costs per MMBtu/yr saved.");
      await keyboardPress(page, "2 upgrades");
      await live(/^Right: 2 upgrades/);
      await keyboardPress(page, "Windows");
      await live(/^Right: one step up on windows/);
      for (const label of ["R-13", "Double pane", "Sealed, 0.5 ACH"]) await driver.keyboardChoose(page, label);
      await live("3 of 3 stars: you matched par.");
      await live(/^Debrief:/);
      for (const label of ["R-21", "Triple pane", "Tight, 0.25 ACH"]) await driver.keyboardChoose(page, label);
      await live("Every path is at its best option.");
      await expect(page.getByRole("status")).toHaveCount(1);
    });

    test("LH-19 sound cues can be turned off by keyboard and pointer", async ({ page }) => {
      // Notes played: every started oscillator must also reach the speakers.
      const oscillators = () =>
        page.evaluate(() => {
          const w = window as unknown as { __started: number; __toSpeakers: number };
          return w.__started === w.__toSpeakers ? w.__started : -1;
        });
      const sound = page.getByRole("checkbox", { name: "Sound", exact: true });
      await expect(sound).toBeChecked();
      await driver.keyboardChoose(page, "R-13");
      await expect.poll(oscillators).toBe(1); // one-note change cue
      await sound.focus();
      await page.keyboard.press("Space");
      await expect(sound).not.toBeChecked();
      await driver.keyboardChoose(page, "R-21");
      await page.waitForTimeout(200);
      expect(await oscillators()).toBe(1);
      await clickAt(page, "checkbox", "Sound");
      await expect(sound).toBeChecked();
      for (const label of ["Double pane", "Sealed, 0.5 ACH"]) await driver.keyboardChoose(page, label); // R-21/double/sealed: $14,500, 52.2: a win
      await expect.poll(oscillators).toBe(1 + 1 + 3); // change cue, then the three-note win cue
    });

    test("LH-19 sound starts off when the system asks for reduced motion", async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.reload();
      await expect(page.getByRole("checkbox", { name: "Sound", exact: true })).not.toBeChecked();
    });

    test("LH-20 opt-in record: off by default, local only, downloadable", async ({ page }) => {
      const record = await optInAndDownload(page, async () => {
        await driver.keyboardChoose(page, "R-13");
        await keyboardPress(page, "2 upgrades");
      });
      expect(record.game).toBe("leaky-house");
      expect(record.events.map((e) => [e.event, e.detail])).toEqual([
        ["choose", { level: "denver", wall: "r13", window: "single", air: "leaky", outcome: "too-leaky", load: 100, cost: 4000 }],
        ["predict", { level: "denver", guess: 2, right: true }],
      ]);
    });

    test("LH-21 progression levels show only their own paths (P1, P2 by keyboard)", async ({ page }) => {
      const group = (name: string) => page.getByRole("radiogroup", { name, exact: true });
      await expect(group("Roof")).toHaveCount(0);
      await driver.keyboardChoose(page, "Minneapolis: attic");
      await expect(page.getByRole("status")).toHaveText(PROGRESSION_STATUS.P1);
      await expect(group("Roof")).toHaveCount(1);
      await expect(group("Foundation")).toHaveCount(0);
      await expect(page.getByText("Roof: 14.2 MMBtu/yr", { exact: true })).toHaveCount(1);
      await expect(
        page.getByRole("img", { name: "House view: heat-loss arrows. Walls 39.8, windows 53.3, air leaks 51.1, roof 14.2 MMBtu/yr.", exact: true }),
      ).toHaveCount(1);
      await expect(page.getByRole("button", { name: "Roof", exact: true })).toHaveCount(1);
      await expect(page.getByRole("button", { name: "Foundation", exact: true })).toHaveCount(0);
      for (const label of ["R-13", "Double pane", "Tight, 0.25 ACH", "R-30"]) await driver.keyboardChoose(page, label);
      await expect(page.getByRole("status")).toHaveText(PROGRESSION_STATUS.P2);
      await expect(page.getByText("3 of 3 stars: you matched par.", { exact: true })).toHaveCount(1);
      await driver.keyboardChoose(page, "Denver");
      await expect(group("Roof")).toHaveCount(0);
      await expect(page.getByText(/^Roof:/)).toBeHidden();
    });

    test("LH-21 P3, P4 by pointer on a 360px screen, every control on screen", async ({ page }) => {
      await narrowViewport(page);
            await driver.pointerChoose(page, "Denver: basement");
      await expect(page.getByRole("status")).toHaveText(PROGRESSION_STATUS.P3);
      for (const label of ["Tight, 0.25 ACH", "R-10"]) await driver.pointerChoose(page, label);
      await expect(page.getByRole("status")).toHaveText(PROGRESSION_STATUS.P4);
      await driver.pointerPress(page, "Foundation");
      await expect(page.getByText(/^(Right|Not quite): one step up on /)).toHaveCount(1);
      await expectControlsOnScreen(page);
      await expect.poll(() => rightMarginInk(page)).toBe(0);
    });

    test("LH-21 cooling level: P5, P6 by keyboard, with the cooling note", async ({ page }) => {
      const group = (name: string) => page.getByRole("radiogroup", { name, exact: true });
      await driver.keyboardChoose(page, "Atlanta: summer");
      await expect(page.getByRole("status")).toHaveText(PROGRESSION_STATUS.P5);
      await expect(page.getByText("Bring the house's yearly heating and cooling load under the target without going over budget.")).toBeVisible();
      await expect(page.getByText(/shrinks its heating and cooling load most\?$/)).toBeVisible();
      await expect(group("Roof")).toHaveCount(1);
      await expect(group("Foundation")).toHaveCount(0);
      await expect(group("System")).toHaveCount(0);
      await expect(page.getByText(/^Simplified model: heating and cooling through the walls/)).toBeVisible();
      await expect(page.getByText(/^Simplified model: heating only/)).toBeHidden();
      await expect(page.getByRole("img", { name: /^House view: heat-flow arrows \(heating and cooling\)\. Walls 24\.6,/ })).toHaveCount(1);
      for (const label of ["R-13", "Double pane", "Sealed, 0.5 ACH"]) await driver.keyboardChoose(page, label);
      await expect(page.getByRole("status")).toHaveText(PROGRESSION_STATUS.P6);
      await expect(page.getByText("3 of 3 stars: you matched par.", { exact: true })).toHaveCount(1);
    });

    test("LH-21 heat-pump level: P7, P8 by pointer on a 360px screen, every control on screen", async ({ page }) => {
      await narrowViewport(page);
      await driver.pointerChoose(page, "Denver: heat pump");
      await expect(page.getByRole("status")).toHaveText(PROGRESSION_STATUS.P7);
      await expect(page.getByRole("radiogroup", { name: "System", exact: true })).toHaveCount(1);
      for (const label of ["Sealed, 0.5 ACH", "Heat pump"]) await driver.pointerChoose(page, label);
      await expect(page.getByRole("status")).toHaveText(PROGRESSION_STATUS.P8);
      await expectControlsOnScreen(page);
      await expect.poll(() => rightMarginInk(page)).toBe(0);
    });

    test("LH-21 the record covers the level's paths", async ({ page }) => {
      const record = await optInAndDownload(page, async () => {
        await driver.keyboardChoose(page, "Minneapolis: attic");
        await driver.keyboardChoose(page, "R-30");
      });
      // Arrow keys check each level they pass on the way, so keep the attic level's events.
      expect(record.events.map((e) => e.detail).filter((d) => d.level === "minneapolis-attic")).toEqual([
        { level: "minneapolis-attic", wall: "r7", window: "single", air: "leaky", roof: "r11", outcome: "too-leaky", load: 158.4, cost: 0 },
        { level: "minneapolis-attic", wall: "r7", window: "single", air: "leaky", roof: "r30", outcome: "too-leaky", load: 149.9, cost: 2500 },
      ]);
    });

    test("LH-22 money and carbon update with each choice, with the 20-year line after a win (F1)", async ({ page }) => {
      await expect(page.getByRole("heading", { name: "Money and carbon" })).toHaveCount(1);
      await expect(page.getByText("Yearly energy bill: $1,458 (existing house $1,458).", { exact: true })).toBeVisible();
      await expect(page.getByText("No upgrades yet.", { exact: true })).toBeVisible();
      // After each choice, the bill and the upgrade line change (oracle values).
      const steps: [string, string, string][] = [
        ["R-13", "Yearly energy bill: $1,277 (existing house $1,458).", "Upgrades: $4,000, saving $181 a year: simple payback 22.1 years."],
        ["Double pane", "Yearly energy bill: $1,007 (existing house $1,458).", "Upgrades: $10,000, saving $451 a year: simple payback 22.2 years."],
        ["Sealed, 0.5 ACH", "Yearly energy bill: $749 (existing house $1,458).", "Upgrades: $11,500, saving $709 a year: simple payback 16.2 years."],
      ];
      for (const [label, bill, upgrades] of steps) {
        await driver.keyboardChoose(page, label);
        await expect(page.getByText(bill, { exact: true })).toBeVisible();
        await expect(page.getByText(upgrades, { exact: true })).toBeVisible();
      }
      for (const line of [
        "Yearly energy bill: $749 (existing house $1,458).",
        "Yearly CO₂: 3.9 metric tons (existing house 7.6).",
        "Upgrades: $11,500, saving $709 a year: simple payback 16.2 years.",
        "20-year cost (upgrades plus 20 years of bills at 2024 prices): $26,480.",
        "Cheapest winning design over 20 years: R-13 walls, double pane windows and tight, 0.25 ACH air sealing, $14,000 upfront and $26,380 over 20 years.",
      ]) {
        await expect(page.getByText(line, { exact: true })).toBeVisible();
      }
      await expect(page.getByText(/^Bills use 2024 state-average residential prices\./)).toBeVisible();
      await expect(page.getByRole("link", { name: "Price and emission sources", exact: true })).toHaveAttribute("href", MONEY_SOURCES_URL);
    });

    test("LH-7 states the simplifications", async ({ page }) => {
      await expect(page.getByText(DISCLAIMER, { exact: true })).toHaveCount(1);
    });
  });
}
