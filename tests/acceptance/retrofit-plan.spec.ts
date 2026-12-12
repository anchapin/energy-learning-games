// Acceptance suite for Retrofit plan (LH-23 in specs/leaky-house.md). Both builds; real keyboard or real pointer.
import { expect, test, type Page } from "@playwright/test";
import { clickAt, expectControlsOnScreen, keyboardPress, narrowViewport } from "./kit";

const BUILDS = [
  { name: "prototype", path: "prototype/retrofit-plan/", canvas: false },
  { name: "scenerystack", path: "sim/retrofit-plan/", canvas: true },
] as const;

// Hand-written oracle from the spec's scenario table (not computed by the model).
const START = "Year 1 of 3. Money available: $6,000. Bill with this year's upgrades: $1,458 a year.";
const W13 = "Walls: R-13 (+$4,000)";
const W21 = "Walls: R-21 (+$3,000)";
const WIN2 = "Windows: Double pane (+$6,000)";
const AIR1 = "Air sealing: Sealed, 0.5 ACH (+$1,500)";
const AIR2 = "Air sealing: Tight, 0.25 ACH (+$2,500)";
const LESSON = "Each year, choose the set of upgrades that gives the lowest bill for the money you have, not just the single biggest saver: unspent money saves nothing, and every saving repeats in each later year.";

const text = (page: Page, t: string) => page.getByText(t, { exact: true });

for (const build of BUILDS) {
  test.describe(build.name, () => {
    const errors: string[] = [];
    const press = async (page: Page, label: string, by: "keyboard" | "pointer") => {
      if (by === "keyboard") return keyboardPress(page, label);
      if (build.canvas) return clickAt(page, "button", label);
      return page.getByRole("button", { name: label, exact: true }).click();
    };
    test.beforeEach(async ({ page }) => {
      errors.length = 0;
      page.on("pageerror", (e) => errors.push(e.message));
      await page.goto(build.path);
      await expect(page.getByRole("status")).toHaveText(START);
    });
    test.afterEach(() => expect(errors).toEqual([]));

    test("R1 by keyboard: the best plan", async ({ page }) => {
      for (const year of [[W13, AIR1, "Finish year 1"], [WIN2, "Finish year 2"], [W21, AIR2, "Finish year 3"]]) {
        for (const label of year) await press(page, label, "keyboard");
      }
      await expect(text(page, "Year 1: R-13 walls and sealed, 0.5 ACH air sealing, $5,500. Bill $1,019 a year.")).toBeVisible();
      await expect(text(page, "Year 2: double pane windows, $6,000. Bill $749 a year.")).toBeVisible();
      await expect(text(page, "Year 3: R-21 walls and tight, 0.25 ACH air sealing, $5,500. Bill $536 a year.")).toBeVisible();
      await expect(page.getByRole("status")).toHaveText("Plan finished. 10-year energy bills: $6,056 (best plan $6,056).");
      await expect(text(page, "You found the best plan.")).toBeVisible();
      await expect(text(page, LESSON)).toBeVisible();
    });

    test("R2 by pointer: same house, another order, and the best plan is shown", async ({ page }) => {
      for (const year of [[AIR1, AIR2, "Finish year 1"], [W13, W21, "Finish year 2"], [WIN2, "Finish year 3"]]) {
        for (const label of year) await press(page, label, "pointer");
      }
      await expect(page.getByRole("status")).toHaveText("Plan finished. 10-year energy bills: $6,163 (best plan $6,056).");
      await expect(text(page, "The best plan: year 1: R-13 walls and sealed, 0.5 ACH air sealing; year 2: double pane windows; year 3: R-21 walls and tight, 0.25 ACH air sealing.")).toBeVisible();
      await press(page, "Plan again", "pointer");
      await expect(page.getByRole("status")).toHaveText(START);
    });

    test("unaffordable steps are disabled, and a year can start over", async ({ page }) => {
      await press(page, WIN2, "keyboard");
      await expect(page.getByRole("status")).toHaveText("Year 1 of 3. Money available: $0. Bill with this year's upgrades: $1,188 a year.");
      await expect(page.getByRole("button", { name: AIR1, exact: true })).toBeDisabled();
      await press(page, "Start this year over", "keyboard");
      await expect(page.getByRole("status")).toHaveText(START);
      await expect(page.getByRole("button", { name: AIR1, exact: true })).toBeEnabled();
    });

    test("keyboard focus is never lost when the pressed control disappears", async ({ page }) => {
      const focusLost = () => page.evaluate(() => document.activeElement === document.body || document.activeElement === null);
      // Buying R-13 hides it and leaves $2,000, so R-21 and double pane are disabled: focus moves to sealed air. Finishing swaps year buttons.
      const focused = (label: string) => page.getByRole("button", { name: label, exact: true }).evaluate((b) => b === document.activeElement);
      const lands = [[W13, AIR1], ["Finish year 1", "Finish year 2"], ["Finish year 2", "Finish year 3"], ["Finish year 3", "Plan again"], ["Plan again", "Finish year 1"]];
      for (const [label, next] of lands) {
        await keyboardPress(page, label!);
        expect(await focusLost(), `focus lost after "${label}"`).toBe(false);
        expect(await focused(next!), `focus after "${label}" should be on "${next}"`).toBe(true);
      }
    });

    test("a pointer press never moves focus (no scroll jump for mouse and touch)", async ({ page }) => {
      await press(page, W13, "pointer");
      await expect(page.getByRole("status")).toHaveText("Year 1 of 3. Money available: $2,000. Bill with this year's upgrades: $1,277 a year.");
      expect(await page.getByRole("button", { name: AIR1, exact: true }).evaluate((b) => b === document.activeElement)).toBe(false);
    });

    test("at 360 px nothing scrolls sideways and every control is on screen", async ({ page }) => {
      await narrowViewport(page, 360);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
      await expectControlsOnScreen(page, 360);
      await press(page, W13, "pointer");
      await expect(page.getByRole("status")).toHaveText("Year 1 of 3. Money available: $2,000. Bill with this year's upgrades: $1,277 a year.");
    });
  });
}
