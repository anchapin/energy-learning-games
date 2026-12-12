// Acceptance suite for specs/fast-or-right.md. Both builds must pass it; input is real keyboard or real pointer.
import { expect, test, type Page } from "@playwright/test";
import { clickAt, keyboardPress, optInAndDownload, rightMarginInk } from "./kit";

const BUILDS = [
  { name: "prototype", path: "prototype/fast-or-right/" },
  { name: "scenerystack", path: "sim/fast-or-right/" },
] as const;

const FULL = "Run full simulation";
const CONFIDENT = "Use surrogate, confident";
const UNSURE = "Use surrogate, flag as unsure";
const NEXT = "Next question";

// Hand-written oracle from the spec's Rounds table (not computed by the model).
const QUESTION = (n: number, r: number) => `Round ${n} of 6. The client asks: what is the yearly wall heat loss with R-${r} walls?`;
const BEST_RESULTS = [
  "Surrogate: 16.2 MMBtu/yr. Full simulation: 16.1 MMBtu/yr. 0.6% off, within 10%. Confident and right: +10 points.",
  "Full simulation: 5.5 MMBtu/yr. Exact, but slow: +4 points. The surrogate would have said −6.2 MMBtu/yr, 212.7% off, not within 10%.",
  "Surrogate: 12.9 MMBtu/yr. Full simulation: 12.5 MMBtu/yr. 3.2% off, within 10%. Confident and right: +10 points.",
  "Full simulation: 37.5 MMBtu/yr. Exact, but slow: +4 points. The surrogate would have said 22.9 MMBtu/yr, 38.9% off, not within 10%.",
  "Surrogate: 11.2 MMBtu/yr. Full simulation: 11.3 MMBtu/yr. 0.9% off, within 10%. Confident and right: +10 points.",
  "Full simulation: 22.5 MMBtu/yr. Exact, but slow: +4 points. The surrogate would have said 19.5 MMBtu/yr, 13.3% off, not within 10%.",
];
const BEST_PLAY = [CONFIDENT, FULL, CONFIDENT, FULL, CONFIDENT, FULL];
const BEST_SCORES = [10, 14, 24, 28, 38, 42];
const ROUND_R = [13, 40, 17, 5, 19, 9];

const text = (page: Page, t: string) => page.getByText(t, { exact: true });

for (const build of BUILDS) {
  test.describe(build.name, () => {
    test.beforeEach(async ({ page }) => {
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      await page.goto(build.path);
      await expect(page.getByRole("status")).not.toBeEmpty();
      expect(errors).toEqual([]);
    });

    test("FR-1 FR-2 FR-3 FR-4 FR-6 best strategy by keyboard scores 42", async ({ page }) => {
      await expect(text(page, "The surrogate was trained on walls from R-11 to R-21.")).toHaveCount(1);
      await expect(text(page, "Score: 0")).toHaveCount(1);
      for (let i = 0; i < 6; i++) {
        await expect(text(page, QUESTION(i + 1, ROUND_R[i]!))).toHaveCount(1);
        await expect(page.getByRole("button", { name: NEXT, exact: true })).toHaveCount(0);
        await keyboardPress(page, BEST_PLAY[i]!);
        await expect(page.getByRole("status")).toHaveText(BEST_RESULTS[i]!);
        await expect(text(page, `Score: ${BEST_SCORES[i]}`)).toHaveCount(1);
        for (const c of [FULL, CONFIDENT, UNSURE]) await expect(page.getByRole("button", { name: c, exact: true })).toBeDisabled();
        if (i < 5) await keyboardPress(page, NEXT);
      }
      await expect(text(page, "Final score 42 of 42.")).toHaveCount(1);
      await expect(
        text(page, "Inside its training range the surrogate's CVRMSE is 3.3%. On this game's questions outside the range, it is 50.1%."),
      ).toHaveCount(1);
      await keyboardPress(page, "Play again");
      await expect(text(page, QUESTION(1, 13))).toHaveCount(1);
      await expect(text(page, "Score: 0")).toHaveCount(1);
      await expect(page.getByText(/^Final score/)).toHaveCount(0);
    });

    test("FR-2 FR-3 FR-6 trusting the surrogate everywhere, by pointer, scores −60", async ({ page }) => {
      for (let i = 0; i < 6; i++) {
        await clickAt(page, "button", CONFIDENT);
        if (i === 1) {
          await expect(page.getByRole("status")).toHaveText(
            "Surrogate: −6.2 MMBtu/yr. Full simulation: 5.5 MMBtu/yr. 212.7% off, not within 10%. Confident and wrong: −30 points.",
          );
        }
        if (i < 5) await clickAt(page, "button", NEXT);
      }
      await expect(text(page, "Final score −60 of 42.")).toHaveCount(1);
    });

    test("FR-3 flagging as unsure limits the loss", async ({ page }) => {
      for (const r of [0, 1, 2, 3, 4]) {
        await keyboardPress(page, r === 4 ? UNSURE : FULL);
        await keyboardPress(page, NEXT);
      }
      await keyboardPress(page, UNSURE); // round 6, R-9: just outside the range
      await expect(page.getByRole("status")).toHaveText(
        "Surrogate: 19.5 MMBtu/yr. Full simulation: 22.5 MMBtu/yr. 13.3% off, not within 10%. Flagged as unsure and wrong: −5 points.",
      );
      await expect(text(page, "Score: 16")).toHaveCount(1); // four full runs (+16), R-19 unsure and right (+5), R-9 unsure and wrong (−5)
    });

    test("FR-10 opt-in record: off by default, local only, downloadable", async ({ page }) => {
      const record = await optInAndDownload(page, async () => {
        await keyboardPress(page, FULL);
        await keyboardPress(page, NEXT);
        await keyboardPress(page, CONFIDENT);
      });
      expect(record.game).toBe("fast-or-right");
      expect(record.events.map((e) => [e.event, e.detail])).toEqual([
        ["answer", { round: 1, r: 13, choice: "full", points: 4, score: 4 }],
        ["answer", { round: 2, r: 40, choice: "confident", points: -30, score: -26 }],
      ]);
    });

    test("FR-7 says it is not a real research model", async ({ page }) => {
      await expect(
        text(
          page,
          "The full simulation here is a one-line heat-loss formula and the surrogate is a straight line fitted to it; neither is a real research model. Degree-days are a real climate normal; other values are illustrative.",
        ),
      ).toHaveCount(1);
    });

    test("FR-8 fits a 360px-wide screen and plays by pointer", async ({ page }) => {
      await page.setViewportSize({ width: 360, height: 740 });
      await page.reload();
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
      await clickAt(page, "button", FULL);
      await expect(page.getByRole("status")).toHaveText(
        "Full simulation: 16.1 MMBtu/yr. Exact, but slow: +4 points. The surrogate would have said 16.2 MMBtu/yr, 0.6% off, within 10%.",
      );
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
      const record = page.getByRole("checkbox", { name: /^Record my choices/ });
      await record.focus();
      await page.keyboard.press("Space");
      await expect.poll(() => rightMarginInk(page)).toBe(0);
    });
  });
}
