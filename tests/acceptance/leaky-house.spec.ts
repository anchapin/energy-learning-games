// Acceptance suite for specs/leaky-house.md. Every build must pass it through its driver.
import { expect, test, type Page } from "@playwright/test";
import {
  AIR_SEALING,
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
};

const radio = (page: Page, name: string) => page.getByRole("radio", { name, exact: true });

const keyboardChoose = async (page: Page, label: string) => {
  await radio(page, label).focus();
  await page.keyboard.press("Space");
};

export const DRIVERS: Driver[] = [
  {
    name: "prototype",
    path: "/prototype/leaky-house/",
    keyboardChoose,
    pointerChoose: async (page, label) => {
      const box = await page.getByText(label, { exact: true }).boundingBox();
      if (!box) throw new Error(`no visible label: ${label}`);
      await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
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
  ["S5", "atlanta", { wall: "r13", window: "single", air: "sealed" }],
];

for (const driver of DRIVERS) {
  test.describe(driver.name, () => {
    test.beforeEach(async ({ page }) => {
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      await page.goto(driver.path);
      await expect(page.getByRole("status")).not.toBeEmpty();
      expect(errors).toEqual([]);
    });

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
      });
    }

    test("LH-6 S2 by pointer", async ({ page }) => {
      const d: Design = { wall: "r13", window: "double", air: "tight" };
      for (const label of labelsFor("denver", d).slice(1)) await driver.pointerChoose(page, label);
      await expectShows(page, "denver", d);
      await expect(page.getByRole("status")).toContainText("Target met!");
    });

    test("LH-7 states the simplifications", async ({ page }) => {
      await expect(page.getByText(DISCLAIMER, { exact: true })).toHaveCount(1);
    });
  });
}
