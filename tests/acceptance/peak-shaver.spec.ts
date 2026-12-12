// Acceptance suite for Peak Shaver (specs/peak-shaver.md). Both builds; real keyboard or real pointer.
import { expect, test, type Page } from "@playwright/test";
import { clickAt, expectControlsOnScreen, narrowViewport } from "./kit";

const BUILDS = [
  { name: "prototype", path: "prototype/peak-shaver/", canvas: false },
  { name: "scenerystack", path: "sim/peak-shaver/", canvas: true },
] as const;

// Hand-written oracle from the spec's scenario table (not computed by the model).
const S1 =
  "Energy $2,756. On-peak demand $1,041 (69.4 kW at 18:00). Maximum demand $347 (69.4 kW at 18:00). Monthly bill $4,144. Not yet the lowest bill.";
const S2 =
  "Energy $1,902. On-peak demand $165 (11.0 kW at 16:00). Maximum demand $176 (35.1 kW at 05:00). Monthly bill $2,243. Lowest bill: you found it.";
const S3 =
  "Energy $1,902. On-peak demand $240 (16.0 kW at 18:00). Maximum demand $176 (35.1 kW at 05:00). Monthly bill $2,318. Not yet the lowest bill.";
const NOT_FULL = "The vans are not full by 07:00. Choose a faster charger or an earlier start.";
const LESSON =
  "Move what can wait out of 16:00–21:00, and spread it so no hour piles up: charge the vans slowly and run the process in the quietest hours. Then let the battery flatten the on-peak window instead of running on a clock. Each demand charge is set by a single hour, so one piled-up hour costs all month.";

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
      await expect(page.getByRole("status")).toHaveText(S1);
    });
    test.afterEach(() => expect(errors).toEqual([]));

    test("S1 to S2 by keyboard: the best plan, and the lesson appears", async ({ page }) => {
      await arrowTo(page, "18:00", "21:00", 1);
      await arrowTo(page, "19.2 kW per van", "7.2 kW per van", 1); // the last radio wraps to the first
      await arrowTo(page, "17:00", "05:00", 2);
      await arrowTo(page, "Off", "Flatten 16:00–21:00", 2);
      await expect(page.getByRole("status")).toHaveText(S2);
      await expect(page.getByText(LESSON, { exact: true })).toBeVisible();
      await expect(page.getByText(/^Load by hour \(kW\): 00:00 28\.7 · .* · 16:00 11\.0 · .* · 23:00 23\.4$/)).toBeVisible();
    });

    test("S3 and S7 by pointer: a battery on a clock misses the peak; slow vans from midnight are not full", async ({ page }) => {
      await pick(page, "21:00");
      await pick(page, "7.2 kW per van");
      await pick(page, "05:00");
      await pick(page, "On a clock: full power from 16:00");
      await expect(page.getByRole("status")).toHaveText(S3);
      await expect(page.getByText(LESSON, { exact: true })).toHaveCount(0);
      await pick(page, "00:00");
      await expect(page.getByRole("status")).toHaveText(NOT_FULL);
    });

    test("at 360 px nothing scrolls sideways and every control is on screen", async ({ page }) => {
      await narrowViewport(page, 360);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
      await expectControlsOnScreen(page, 360);
      await pick(page, "Flatten 16:00–21:00");
      await expect(page.getByRole("status")).toHaveText(/^Energy \$2,598\. On-peak demand \$741 \(49\.4 kW at 18:00\)\./);
    });
  });
}
