// Acceptance suite for Portfolio Standard (specs/portfolio-standard.md). Both builds; real keyboard or real pointer.
import { expect, test, type Page } from "@playwright/test";
import { clickAt, expectControlsOnScreen, keyboardPress, narrowViewport } from "./kit";

const BUILDS = [
  { name: "prototype", path: "prototype/portfolio-standard/", canvas: false },
  { name: "scenerystack", path: "sim/portfolio-standard/", canvas: true },
] as const;

// Hand-written oracle from the spec (not computed by the model).
const START =
  "Period 1 of 3 (years 1–3). Money available: $2,000,000. Target: 90% of each building's starting energy use. Bills $446,974 and fines $754,000 a year with this period's choices.";
const TUNE = [
  "Office in Atlanta: tune-up (+$50,000)", "School in Seattle: tune-up (+$40,000)", "Hotel in Denver: tune-up (+$60,000)",
  "Office in Minneapolis: tune-up (+$30,000)", "Clinic in Fairbanks: tune-up (+$20,000)",
];
const DEEP_FAI = "Clinic in Fairbanks: deep retrofit (+$600,000)";
const DEEP_ATL = "Office in Atlanta: deep retrofit (+$1,250,000)";
const DEEP_MSP = "Office in Minneapolis: deep retrofit (+$750,000)";
const DEEP_DEN = "Hotel in Denver: deep retrofit (+$2,100,000)";
const LESSON =
  "Tune up every building first. Then, counting the fines you avoid, spend each period's money right away on the deep retrofits that pay back by year 10, biggest saving first. On energy bills alone none of them pays back; where one doesn't pay back even with the fines avoided, as at the school in Seattle, paying the fine is cheaper.";
const BEST = [[...TUNE, DEEP_MSP, DEEP_FAI, "Finish period 1"], [DEEP_DEN, "Finish period 2"], [DEEP_ATL, "Finish period 3"]];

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

    test("P1 by keyboard: the best plan", async ({ page }) => {
      for (const period of BEST) for (const label of period) await press(page, label, "keyboard");
      await expect(
        text(page, "Period 1: Office in Atlanta (tune-up), School in Seattle (tune-up), Hotel in Denver (tune-up), Office in Minneapolis (tune-up, deep retrofit) and Clinic in Fairbanks (tune-up, deep retrofit), $1,550,000. Bills $342,468 and fines $0 a year."),
      ).toBeVisible();
      await expect(text(page, "Period 2: Hotel in Denver (deep retrofit), $2,100,000. Bills $307,258 and fines $128,000 a year.")).toBeVisible();
      await expect(text(page, "Period 3: Office in Atlanta (deep retrofit), $1,250,000. Bills $279,970 and fines $192,000 a year.")).toBeVisible();
      await expect(page.getByRole("status")).toHaveText("Plan finished. 10-year cost: $9,121,058 (best plan $9,121,058).");
      await expect(text(page, "You found the best plan.")).toBeVisible();
      await expect(text(page, LESSON)).toBeVisible();
    });

    test("P2 by pointer: tune-ups only, then the best plan is shown and Plan again restarts", async ({ page }) => {
      for (const label of [...TUNE, "Finish period 1", "Finish period 2", "Finish period 3"]) await press(page, label, "pointer");
      await expect(page.getByRole("status")).toHaveText("Plan finished. 10-year cost: $11,162,270 (best plan $9,121,058).");
      await expect(
        text(page, "The best plan: period 1: Office in Atlanta (tune-up), School in Seattle (tune-up), Hotel in Denver (tune-up), Office in Minneapolis (tune-up, deep retrofit) and Clinic in Fairbanks (tune-up, deep retrofit); period 2: Hotel in Denver (deep retrofit); period 3: Office in Atlanta (deep retrofit)."),
      ).toBeVisible();
      await press(page, "Plan again", "pointer");
      await expect(page.getByRole("status")).toHaveText(START);
    });

    test("building lines, a disabled unaffordable retrofit, and starting a period over", async ({ page }) => {
      await press(page, TUNE[2]!, "keyboard");
      await expect(text(page, "Hotel in Denver: tune-up, energy use 93.5 kBtu/ft² against a target of 99. Fine $0 a year.")).toBeVisible();
      await expect(page.getByRole("button", { name: DEEP_DEN, exact: true })).toBeDisabled();
      await press(page, "Start this period over", "keyboard");
      await expect(page.getByRole("status")).toHaveText(START);
      await expect(text(page, "Hotel in Denver: none, energy use 110 kBtu/ft² against a target of 99. Fine $264,000 a year.")).toBeVisible();
    });

    test("keyboard focus moves to the clinic's deep retrofit after its tune-up", async ({ page }) => {
      await press(page, TUNE[4]!, "keyboard");
      expect(await page.getByRole("button", { name: DEEP_FAI, exact: true }).evaluate((b) => b === document.activeElement)).toBe(true);
    });

    test("at 360 px nothing scrolls sideways and every control is on screen", async ({ page }) => {
      await narrowViewport(page, 360);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
      await expectControlsOnScreen(page, 360);
      await press(page, TUNE[0]!, "pointer");
      await expect(page.getByRole("status")).toHaveText(
        "Period 1 of 3 (years 1–3). Money available: $1,950,000. Target: 90% of each building's starting energy use. Bills $430,601 and fines $594,000 a year with this period's choices.",
      );
    });
  });
}
