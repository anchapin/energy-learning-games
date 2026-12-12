// Acceptance suite for Balance Point (specs/balance-point.md). Both builds; real keyboard or real pointer.
import { expect, test, type Page } from "@playwright/test";
import { clickAt, expectControlsOnScreen, narrowViewport } from "./kit";

const BUILDS = [
  { name: "prototype", path: "prototype/balance-point/", canvas: false },
  { name: "scenerystack", path: "sim/balance-point/", canvas: true },
] as const;

// Hand-written oracle from the spec's scenario table (not computed by the model).
const START =
  "Balance point 23.7°F. Cold year: 3,166 cold hours. Normal year: 8,562 kWh, $1,323 a year. 15-year cost $30,845. Not yet the lowest cost with no cold hours.";
const BEST =
  "Balance point 16.1°F. Cold year: 0 cold hours. Normal year: 9,420 kWh, $1,455 a year. 15-year cost $35,575. Lowest cost with no cold hours: you found it.";
const LESSON =
  "Size the heat pump to carry the house down to a balance point between 10 and 20°F and let a little backup cover the coldest hours. A smaller unit runs on resistance heat; a bigger one costs more and cycles in mild weather, so it saves almost nothing.";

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
        "Balance point 23.7°F. Cold year: 0 cold hours. Normal year: 10,346 kWh, $1,598 a year. 15-year cost $36,470. Not yet the lowest cost with no cold hours.",
      );
      await arrowTo(page, "24,000 Btu/h ($11,000)", "30,000 Btu/h ($12,250)", "ArrowDown", 1);
      await expect(page.getByRole("status")).toHaveText(BEST);
      await expect(page.getByText(LESSON, { exact: true })).toBeVisible();
      await expect(page.getByText("At -5°F: the house needs 35,000 Btu/h; the heat pump gives 20,000 and the backup 34,120.", { exact: true })).toBeVisible();
    });

    test("B4 and B6 by pointer: too little backup leaves cold hours; an oversized unit costs more", async ({ page }) => {
      await pick(page, "30,000 Btu/h ($12,250)");
      await pick(page, "5 kW ($1,000)");
      await expect(page.getByRole("status")).toHaveText(
        "Balance point 16.1°F. Cold year: 62 cold hours. Normal year: 9,420 kWh, $1,455 a year. 15-year cost $35,075. Not yet the lowest cost with no cold hours.",
      );
      await expect(page.getByText(LESSON, { exact: true })).toHaveCount(0);
      await pick(page, "48,000 Btu/h ($16,000)");
      await expect(page.getByRole("status")).toHaveText(
        "Balance point −1.7°F. Cold year: 0 cold hours. Normal year: 9,430 kWh, $1,457 a year. 15-year cost $38,855. Not yet the lowest cost with no cold hours.",
      );
    });

    test("at 360 px nothing scrolls sideways and every control is on screen", async ({ page }) => {
      await narrowViewport(page, 360);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
      await expectControlsOnScreen(page, 360);
      await pick(page, "36,000 Btu/h ($13,500)");
      await expect(page.getByRole("status")).toHaveText(/^Balance point 9\.2°F\. Cold year: 2,067 cold hours\./);
    });
  });
}
