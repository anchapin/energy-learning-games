// Acceptance suite for Setback Showdown (specs/setback-showdown.md). Both builds; real keyboard or real pointer.
import { expect, test, type Page } from "@playwright/test";
import { clickAt, expectControlsOnScreen, narrowViewport } from "./kit";

const BUILDS = [
  { name: "prototype", path: "prototype/setback-showdown/", canvas: false },
  { name: "scenerystack", path: "sim/setback-showdown/", canvas: true },
] as const;

// Hand-written oracle from the spec's scenario table (not computed by the model).
const T1 = "January gas bill $145, the same as no setback. Cold hours while awake: 0.0. Not yet the lowest bill with no cold hours.";
const T2 = "January gas bill $141, $4 less than no setback. Cold hours while awake: 0.0. Lowest bill with no cold hours, within $2: you found it.";
const T3 = "January gas bill $139, $6 less than no setback. Cold hours while awake: 49.6. Not yet the lowest bill with no cold hours.";
const T5 = "January electric bill $286, $32 more than no setback. Cold hours while awake: 0.0. Backup strips on for 42.2 hours. Not yet the lowest bill with no cold hours.";
const T6 =
  "January electric bill $251, $3 less than no setback. Cold hours while awake: 0.0. Backup strips on for 0.3 hours. Lowest bill with no cold hours, within $2: you found it.";
const GAS = /^With a furnace, a night setback saves/;
const HP = /^With a heat pump, jumping back to 68°F turns on the backup strips/;

for (const build of BUILDS) {
  test.describe(build.name, () => {
    const errors: string[] = [];
    const pick = async (page: Page, label: string) => (build.canvas ? clickAt(page, "radio", label) : page.getByText(label, { exact: true }).click());
    /** Real keyboard: focus the group's checked radio, then arrow to the target. */
    const arrowTo = async (page: Page, from: string, to: string, presses: number) => {
      await page.getByRole("radio", { name: from, exact: true }).focus();
      for (let i = 0; i < presses; i++) await page.keyboard.press("ArrowDown");
      await expect(page.getByRole("radio", { name: to, exact: true })).toBeChecked();
    };
    test.beforeEach(async ({ page }) => {
      errors.length = 0;
      page.on("pageerror", (e) => errors.push(e.message));
      await page.goto(build.path);
      await expect(page.getByRole("status")).toHaveText(T1);
    });
    test.afterEach(() => expect(errors).toEqual([]));

    test("T1 to T3 by keyboard: a furnace setback saves if it recovers in time", async ({ page }) => {
      await arrowTo(page, "None", "8°F", 2);
      await expect(page.getByRole("status")).toHaveText(T3);
      await expect(page.getByText(GAS)).toHaveCount(0);
      await arrowTo(page, "06:00", "03:00", 1); // the last radio wraps to the first
      await expect(page.getByRole("status")).toHaveText(T2);
      await expect(page.getByText(GAS)).toBeVisible();
    });

    test("T5 and T6 by pointer: a heat pump's jump wakes the strips; a small ramped setback saves a little", async ({ page }) => {
      await pick(page, "Heat pump with backup strips");
      await pick(page, "8°F");
      await pick(page, "03:00");
      await expect(page.getByRole("status")).toHaveText(T5);
      await pick(page, "4°F");
      await pick(page, "Ramp 2°F an hour");
      await expect(page.getByRole("status")).toHaveText(T6);
      await expect(page.getByText(HP)).toBeVisible();
    });

    test("at 360 px nothing scrolls sideways and every control is on screen", async ({ page }) => {
      await narrowViewport(page, 360);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
      await expectControlsOnScreen(page, 360);
      await pick(page, "Heat pump with backup strips");
      await expect(page.getByRole("status")).toHaveText(/^January electric bill \$254, the same as no setback\./);
    });
  });
}
