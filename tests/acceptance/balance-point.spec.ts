// Acceptance suite for Balance Point (specs/balance-point.md). Both builds; real keyboard or real pointer.
import { expect, test, type Page } from "@playwright/test";
import { clickAt, expectControlsOnScreen, narrowViewport } from "./kit";

const BUILDS = [
  { name: "prototype", path: "prototype/balance-point/", canvas: false },
  { name: "scenerystack", path: "sim/balance-point/", canvas: true },
] as const;

// Hand-written oracle from the spec's scenario table (not computed by the model).
const START =
  "Balance point 23.7°F. Cold hours in 25 years: 36,511. Average year: 7,930 kWh, $1,225. 15-year cost $29,375. Not yet the lowest cost with no cold hours.";
const BEST =
  "Balance point 9.2°F. Cold hours in 25 years: 0. Average year: 9,783 kWh, $1,511. 15-year cost $37,665. Lowest cost with no cold hours, within $100: you found it.";
const LESSON =
  "Go up a size only while 15 years of bill savings beat the extra cost; each size up saves less than the one before. Then add just enough backup to cover the coldest hours on record, and no more.";

for (const build of BUILDS) {
  test.describe(build.name, () => {
    const errors: string[] = [];
    const pick = async (page: Page, label: string) => (build.canvas ? clickAt(page, "radio", label) : page.getByText(label, { exact: true }).click());
    /** Real keyboard: focus the group's checked radio, then arrow to the target. */
    const arrowTo = async (page: Page, from: string, to: string, key: "ArrowDown" | "ArrowUp", presses: number) => {
      await page.getByRole("radio", { name: from, exact: true }).focus();
      for (let i = 0; i < presses; i++) await page.keyboard.press(key);
      await expect(page.getByRole("radio", { name: to, exact: true })).toBeChecked();
    };
    test.beforeEach(async ({ page }) => {
      errors.length = 0;
      page.on("pageerror", (e) => errors.push(e.message));
      await page.goto(build.path);
      await expect(page.getByRole("status")).toHaveText(START);
    });
    test.afterEach(() => expect(errors).toEqual([]));

    test("B1 to B3 by keyboard: find the best design, and the lesson appears", async ({ page }) => {
      await expect(page.getByText("At -5°F: the house needs 35,000 Btu/h; the heat pump gives 16,000 and the backup 0. Short.", { exact: true })).toBeVisible();
      await arrowTo(page, "None ($0)", "10 kW ($1,500)", "ArrowDown", 2);
      await expect(page.getByRole("status")).toHaveText(
        "Balance point 23.7°F. Cold hours in 25 years: 2. Average year: 11,281 kWh, $1,743. 15-year cost $38,645. Not yet the lowest cost with no cold hours.",
      );
      await arrowTo(page, "24,000 Btu/h ($11,000)", "36,000 Btu/h ($13,500)", "ArrowDown", 2);
      await expect(page.getByRole("status")).toHaveText(BEST);
      await expect(page.getByText(LESSON, { exact: true })).toBeVisible();
      await expect(page.getByText("At -20°F: the house needs 42,500 Btu/h; the heat pump gives 19,500 and the backup 34,120.", { exact: true })).toBeVisible();
    });

    test("B5, B4 and B6 by pointer: too little backup is cold; the runner-up counts as best; an oversized unit costs more", async ({ page }) => {
      await pick(page, "36,000 Btu/h ($13,500)");
      await pick(page, "5 kW ($1,000)");
      await expect(page.getByRole("status")).toHaveText(
        "Balance point 9.2°F. Cold hours in 25 years: 334. Average year: 9,772 kWh, $1,510. 15-year cost $37,150. Not yet the lowest cost with no cold hours.",
      );
      await expect(page.getByText(LESSON, { exact: true })).toHaveCount(0);
      await pick(page, "10 kW ($1,500)");
      await pick(page, "30,000 Btu/h ($12,250)");
      await expect(page.getByRole("status")).toHaveText(
        "Balance point 16.1°F. Cold hours in 25 years: 0. Average year: 10,326 kWh, $1,595. 15-year cost $37,675. Lowest cost with no cold hours, within $100: you found it.",
      );
      await expect(page.getByText(LESSON, { exact: true })).toBeVisible();
      await pick(page, "48,000 Btu/h ($16,000)");
      await expect(page.getByRole("status")).toHaveText(
        "Balance point −1.7°F. Cold hours in 25 years: 0. Average year: 9,281 kWh, $1,434. 15-year cost $39,010. Not yet the lowest cost with no cold hours.",
      );
    });

    test("at 360 px nothing scrolls sideways and every control is on screen", async ({ page }) => {
      await narrowViewport(page, 360);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
      await expectControlsOnScreen(page, 360);
      await pick(page, "36,000 Btu/h ($13,500)");
      await expect(page.getByRole("status")).toHaveText(/^Balance point 9\.2°F\. Cold hours in 25 years: 12,997\./);
    });
  });
}
