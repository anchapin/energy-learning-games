// Acceptance suite for Air Loop Builder (specs/air-loop-builder.md). Both builds; real keyboard or real pointer.
import { expect, test, type Page } from "@playwright/test";
import { clickAt, expectControlsOnScreen, narrowViewport } from "./kit";

const BUILDS = [
  { name: "prototype", path: "prototype/air-loop-builder/", canvas: false },
  { name: "scenerystack", path: "sim/air-loop-builder/", canvas: true },
] as const;

// Hand-written oracle from the spec's scenario table (not computed by the model).
const A1 =
  "Three typical days cost $76.43: cooling $30.00, heating $22.93, fan $23.50. Zone-hours outside 70–75°F: 0 of 108. Not yet the lowest cost with every zone comfortable.";
const A2 =
  "Three typical days cost $32.30: cooling $11.72, heating $10.55, fan $10.03. Zone-hours outside 70–75°F: 0 of 108. Lowest cost with every zone comfortable, within $2: you found it.";
const LESSON = /^Each piece has a job\./;

for (const build of BUILDS) {
  test.describe(build.name, () => {
    const errors: string[] = [];
    const pick = async (page: Page, label: string) => (build.canvas ? clickAt(page, "radio", label) : page.getByText(label, { exact: true }).click());
    const arrowTo = async (page: Page, from: string, to: string, presses: number) => {
      await page.getByRole("radio", { name: from, exact: true }).focus();
      for (let i = 0; i < presses; i++) await page.keyboard.press("ArrowDown");
      await expect(page.getByRole("radio", { name: to, exact: true })).toBeChecked();
    };
    test.beforeEach(async ({ page }) => {
      errors.length = 0;
      page.on("pageerror", (e) => errors.push(e.message));
      await page.goto(build.path);
      await expect(page.getByRole("status")).toHaveText(A1);
    });
    test.afterEach(() => expect(errors).toEqual([]));

    test("A1 to A2 by keyboard: VAV with reheat, a variable-speed fan and an economizer", async ({ page }) => {
      await arrowTo(page, "Constant speed", "Variable speed", 1);
      await arrowTo(page, "Constant volume with reheat", "VAV with reheat", 1);
      await arrowTo(page, "Minimum (20%)", "Economizer (up to 100% below 65°F)", 1);
      await expect(page.getByRole("status")).toHaveText(A2);
      await expect(page.getByText(LESSON)).toBeVisible();
    });

    test("A4 and A5 by pointer: no reheat freezes the north zone; outdoor reset starves the core", async ({ page }) => {
      await pick(page, "Variable speed");
      await pick(page, "Economizer (up to 100% below 65°F)");
      await pick(page, "VAV, no reheat");
      await expect(page.getByRole("status")).toHaveText(/^Three typical days cost \$21\.75: .* Zone-hours outside 70–75°F: 41 of 108\. Not yet/);
      await expect(page.getByText("Worst: the north zone at 32.7°F, January 07:00.")).toBeVisible();
      await pick(page, "VAV with reheat");
      await pick(page, "Reset by outdoor temperature (55–62°F)");
      await expect(page.getByRole("status")).toHaveText(/^Three typical days cost \$32\.64: .* Zone-hours outside 70–75°F: 24 of 108\. Not yet/);
      await expect(page.getByText("Worst: the core at 77.5°F, January 06:00.")).toBeVisible();
      await expect(page.getByText(LESSON)).toHaveCount(0);
    });

    test("at 360 px nothing scrolls sideways and every control is on screen", async ({ page }) => {
      await narrowViewport(page, 360);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
      await expectControlsOnScreen(page, 360);
      await pick(page, "VAV with reheat");
      await expect(page.getByRole("status")).toHaveText(/^Three typical days cost \$51\.06:/);
    });
  });
}
