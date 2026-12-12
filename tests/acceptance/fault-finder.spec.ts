// Acceptance suite for Fault Finder (specs/fault-finder.md). Both builds; real keyboard or real pointer.
import { expect, test, type Page } from "@playwright/test";
import { clickAt, expectControlsOnScreen, narrowViewport } from "./kit";

const BUILDS = [
  { name: "prototype", path: "prototype/fault-finder/", canvas: false },
  { name: "scenerystack", path: "sim/fault-finder/", canvas: true },
] as const;

// Hand-written oracle from the spec's scenario table (not computed by the model).
const F2 = "Right. Both valves are open in the same hours: heating 30% and cooling 48%. It wastes 622 kBtu of heating and 622 kBtu of cooling a day.";
const F3 = "Not this one. Every reading here is what the controls should do.";
const LESSON = /^Each fault leaves a signature/;
const ANSWERS = ["Heating and cooling at the same time", "No fault", "Running on an all-day schedule", "Outdoor-air damper stuck open"]; // cases 1–4

for (const build of BUILDS) {
  test.describe(build.name, () => {
    const errors: string[] = [];
    const group = (page: Page, n: number) => page.getByRole("radiogroup", { name: `Air handler ${n}: Diagnosis`, exact: true });
    const pick = async (page: Page, n: number, label: string) =>
      build.canvas ? clickAt(page, "radio", label, group(page, n)) : group(page, n).getByText(label, { exact: true }).click();
    test.beforeEach(async ({ page }) => {
      errors.length = 0;
      page.on("pageerror", (e) => errors.push(e.message));
      await page.goto(build.path);
      await expect(page.getByRole("status")).toHaveText("Diagnosed correctly: 0 of 4. Right on the first try: 0.");
    });
    test.afterEach(() => expect(errors).toEqual([]));

    test("F2 and F3 by keyboard: a right diagnosis shows evidence and waste; a wrong one shows a clue", async ({ page }) => {
      await expect(page.getByText("06:00: outdoor 39.4°F, mixed air 55.0°F, supply air 55.0°F, outdoor-air damper 52%, heating valve 30%, cooling valve 48%.")).toBeVisible();
      await group(page, 1).getByRole("radio", { name: "Not diagnosed yet", exact: true }).focus();
      await page.keyboard.press("ArrowDown");
      await expect(group(page, 1).getByRole("radio", { name: ANSWERS[0], exact: true })).toBeChecked();
      await expect(page.getByText(F2)).toBeVisible();
      await expect(page.getByRole("status")).toHaveText("Diagnosed correctly: 1 of 4. Right on the first try: 1.");
      await group(page, 2).getByRole("radio", { name: "Not diagnosed yet", exact: true }).focus();
      await page.keyboard.press("ArrowDown");
      await page.keyboard.press("ArrowDown");
      await expect(page.getByText(F3)).toBeVisible();
      await page.keyboard.press("ArrowDown");
      await page.keyboard.press("ArrowDown"); // case 2's right answer, "No fault", but on the fourth try
      await expect(page.getByRole("status")).toHaveText("Diagnosed correctly: 2 of 4. Right on the first try: 1.");
      await expect(page.getByText(LESSON)).toHaveCount(0);
    });

    test("F4 by pointer: all four right shows the lesson", async ({ page }) => {
      for (const [i, answer] of ANSWERS.entries()) await pick(page, i + 1, answer);
      await expect(page.getByRole("status")).toHaveText("Diagnosed correctly: 4 of 4. Right on the first try: 4. All four: well done.");
      await expect(page.getByText(LESSON)).toBeVisible();
      await expect(page.getByText("Right. Mixed air follows outdoor air while the damper command says 20%: the damper is stuck open. It wastes 316 kBtu of heating a day.")).toBeVisible();
    });

    test("at 360 px nothing scrolls sideways and every control is on screen", async ({ page }) => {
      await narrowViewport(page, 360);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
      await expectControlsOnScreen(page, 360);
      await pick(page, 4, ANSWERS[3]!);
      await expect(page.getByRole("status")).toHaveText("Diagnosed correctly: 1 of 4. Right on the first try: 1.");
    });
  });
}
