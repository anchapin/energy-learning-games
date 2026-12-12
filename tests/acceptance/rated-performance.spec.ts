// Acceptance suite for specs/rated-performance.md. Both builds must pass it; input is real keyboard or real pointer.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { clickAt, expectControlsOnScreen, keyboardPress, narrowViewport } from "./kit";

const BUILDS = [
  { name: "prototype", path: "prototype/rated-performance/", canvas: false },
  { name: "scenerystack", path: "sim/rated-performance/", canvas: true },
] as const;

// Hand-written oracle from the spec's Scenarios table (not computed by the model).
const R1 = "0 of 5 points. Proposed 64.0 MMBtu/yr vs baseline 64.0: 0.0% better. Cost $0 of $6,000 budget.";
const R2 = "4 of 5 points. Proposed 49.8 MMBtu/yr vs baseline 64.0: 22.2% better. Cost $5,500 of $6,000 budget.";
const R3 = "3 of 5 points. Proposed 69.8 MMBtu/yr vs baseline 84.0: 16.9% better. Cost $5,500 of $6,000 budget.";
const R4 = "5 of 5 points. Proposed 39.8 MMBtu/yr vs baseline 54.0: 26.3% better. Cost $5,500 of $6,000 budget.";

const radio = (page: Page, name: string) => page.getByRole("radio", { name, exact: true });
const text = (page: Page, t: string) => page.getByText(t, { exact: true });

/** Real keyboard: Tab into the option's group, then arrow keys until it is checked. */
async function keyboardChoose(page: Page, label: string) {
  const target = radio(page, label);
  const group = page.getByRole("radiogroup").filter({ has: target });
  for (let i = 0; !(await group.evaluate((g) => g.contains(document.activeElement))); i++) {
    if (i > 40) throw new Error(`Tab never reached the group holding "${label}"`);
    await page.keyboard.press("Tab");
  }
  for (let i = 0; !(await target.isChecked()); i++) {
    if (i > 3) throw new Error(`Arrow keys never checked "${label}"`);
    await page.keyboard.press("ArrowDown");
  }
}
async function pointerChoose(page: Page, label: string, canvas: boolean) {
  if (canvas) return clickAt(page, "radio", label);
  const box = await text(page, label).boundingBox(); // the prototype's visible label text
  if (!box) throw new Error(`no visible label: ${label}`);
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
}

for (const build of BUILDS) {
  test.describe(build.name, () => {
    const errors: string[] = [];
    test.beforeEach(async ({ page }) => {
      errors.length = 0;
      page.on("pageerror", (e) => errors.push(e.message));
      await page.goto(build.path);
      await expect(page.getByRole("status")).toHaveText(R1);
    });
    test.afterEach(() => expect(errors).toEqual([]));

    test("RP-2 six named groups open on typical use and the reference design", async ({ page }) => {
      for (const name of ["Building use", "Walls", "Windows", "Air sealing", "Lighting", "Heat pump"]) {
        await expect(page.getByRole("radiogroup", { name, exact: true })).toHaveCount(1);
      }
      for (const label of ["Typical plug loads (20 MMBtu/yr)", "R-13 (reference)", "Double pane (reference)", "Sealed, 0.5 ACH (reference)", "1.0 W/ft² (reference)", "COP 2.5 (reference)"]) {
        await expect(radio(page, label)).toBeChecked();
      }
    });

    test("RP-3..6 R2 then R3 and R4 by keyboard: same design, plug loads change the score", async ({ page }) => {
      await keyboardChoose(page, "0.5 W/ft² (+$3,000)");
      await keyboardChoose(page, "COP 3.0 (+$2,500)");
      await expect(page.getByRole("status")).toHaveText(R2);
      await expect(text(page, "Baseline: heating 23.5, lighting 20.5, plug and process 20.0, total 64.0 MMBtu/yr.")).toBeVisible();
      await expect(text(page, "Proposed: heating 19.6, lighting 10.2, plug and process 20.0, total 49.8 MMBtu/yr.")).toBeVisible();
      await expect(text(page, "Plug and process loads: 20.0 MMBtu/yr in both models. Without them this design would be 32.3% better instead of 22.2%.")).toBeVisible();
      await expect(text(page, "Most points possible here: 4 of 5. You reached the most points possible here.")).toBeVisible();
      await keyboardChoose(page, "Heavy plug loads (40 MMBtu/yr)");
      await expect(page.getByRole("status")).toHaveText(R3);
      await expect(text(page, "Plug and process loads: 40.0 MMBtu/yr in both models. Without them this design would be 32.3% better instead of 16.9%.")).toBeVisible();
      await keyboardChoose(page, "Light plug loads (10 MMBtu/yr)");
      await expect(page.getByRole("status")).toHaveText(R4);
    });

    test("RP-3 R5 over budget by pointer", async ({ page }) => {
      await pointerChoose(page, "Triple pane (+$5,000)", build.canvas);
      await pointerChoose(page, "Tight, 0.25 ACH (+$2,500)", build.canvas);
      await expect(page.getByRole("status")).toHaveText(/^Over budget\. .* Cost \$7,500 of \$6,000 budget\.$/);
    });

    test("RP-1 baseline quiz by keyboard, then by pointer", async ({ page }) => {
      await expect(text(page, "Input 1 of 6: Walls. What does the baseline model use?")).toBeVisible();
      await keyboardPress(page, "Reference value");
      await expect(text(page, "Right: this is a regulated input, so the baseline uses the method's fixed reference value for walls and every design is measured against the same yardstick.")).toBeVisible();
      await expect(text(page, "Baseline rules: 1 of 6 right.")).toBeVisible();
      await expect(page.getByRole("button", { name: "Reference value", exact: true })).toBeDisabled();
      await keyboardPress(page, "Next input");
      await expect(text(page, "Input 2 of 6: Windows. What does the baseline model use?")).toBeVisible();
      await keyboardPress(page, "Same as proposed");
      await expect(text(page, "Not quite: this is a regulated input, so the baseline uses the method's fixed reference value for windows. Copying the design would let the design grade itself.")).toBeVisible();
      for (let i = 0; i < 3; i++) {
        await keyboardPress(page, "Next input");
        await keyboardPress(page, "Reference value");
      }
      await keyboardPress(page, "Next input");
      await expect(text(page, "Baseline rules: 4 of 6 right.")).toBeVisible();
      await expect(text(page, "Input 6 of 6: Plug and process loads. What does the baseline model use?")).toBeVisible();
      // Pointer last: the SceneryStack build drops a key press within ~100 ms of a pointer click (faster than a person).
      if (build.canvas) await clickAt(page, "button", "Same as proposed");
      else await page.getByRole("button", { name: "Same as proposed", exact: true }).click();
      await expect(text(page, "Right: plug and process loads are unregulated, so both models use the same value, whatever the design.")).toBeVisible();
      await expect(text(page, "Baseline rules: 5 of 6 right.")).toBeVisible();
      await expect(text(page, "Baseline set up: all six inputs answered.")).toBeVisible();
      await expect(page.getByRole("button", { name: "Reference value", exact: true })).toBeHidden();
      await expect(page.getByRole("button", { name: "Next input", exact: true })).toBeHidden();
    });

    test("RP-1 a double-click answers one input only (regression)", async ({ page }) => {
      const target = page.getByRole("button", { name: "Reference value", exact: true });
      const box = (await target.boundingBox())!;
      await page.mouse.dblclick(box.x + box.width / 2, box.y + box.height / 2);
      await expect(text(page, "Baseline rules: 1 of 6 right.")).toBeVisible();
      await expect(text(page, "Input 1 of 6: Walls. What does the baseline model use?")).toBeVisible();
      await expect(text(page, "Right: this is a regulated input, so the baseline uses the method's fixed reference value for walls and every design is measured against the same yardstick.")).toBeVisible();
    });

    test("RP-7 says it is a simplified teaching version", async ({ page }) => {
      await expect(page.getByText(/^A simplified teaching version in the style of a performance-rating method, not any official method or rating system\./)).toBeVisible();
    });

    test("RP-9 at 360 px nothing scrolls sideways and every control is on screen", async ({ page }) => {
      await narrowViewport(page, 360);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
      await expectControlsOnScreen(page, 360);
      await pointerChoose(page, "COP 3.5 (+$5,000)", build.canvas);
      await expect(page.getByRole("status")).toHaveText(/^\d of 5 points\./);
    });
  });
}

test("RP-7 no built file names a rating system or standard", () => {
  test.skip(!!process.env.PW_BASE_URL, "scans the local build; the deployed run has none");
  const files: string[] = [];
  const walk = (dir: string) => readdirSync(dir).forEach((f) => (statSync(join(dir, f)).isDirectory() ? walk(join(dir, f)) : files.push(join(dir, f))));
  walk("dist");
  const hits = files
    .filter((f) => /\.(html|js|css)$/.test(f))
    .filter((f) => /\bLEED\b|ASHRAE|90\.1-20|Appendix G|ENERGY STAR|USGBC|\bIECC\b|Local Law 97|\bLL97\b|BERDO|Energize Denver|Clean Buildings|\bBEPS\b|Portfolio Manager|Building Emissions Reduction/i.test(readFileSync(f, "utf8")));
  expect(hits).toEqual([]);
});
