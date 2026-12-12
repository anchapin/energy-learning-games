// Golden record of every number and sentence the five original levels produce (#20). Generated on main before the
// progression refactor; it must not change unless the spec changes first.
import { expect, it } from "vitest";
import * as M from "./model";

const ORIGINAL = ["atlanta", "seattle", "denver", "minneapolis", "fairbanks"] as const;
const BASE = { wall: ["r7", "r13", "r21"], window: ["single", "double", "triple"], air: ["leaky", "sealed", "tight"] } as const;
const designs = BASE.wall.flatMap((wall) => BASE.window.flatMap((window) => BASE.air.map((air) => ({ wall, window, air }) as M.Design)));

it("the original five levels are unchanged", async () => {
  const out: Record<string, unknown> = { disclaimer: M.DISCLAIMER, glossary: M.GLOSSARY };
  for (const id of ORIGINAL) {
    const level = M.levelById(id);
    out[id] = {
      level,
      par: M.parText(level),
      fewest: M.fewestUpgradesToWin(level),
      predictions: [1, 2, 3].map((g) => M.predictionText(level, g)),
      designs: Object.fromEntries(
        designs.map((d) => {
          const r = M.evaluate(d, level);
          return [
            `${d.wall}/${d.window}/${d.air}`,
            {
              result: r,
              outcome: M.outcomeText(r, level),
              breakdown: M.breakdownLines(r.loss),
              stars: M.starsText(r, level),
              change: M.changeText(M.DEFAULT_DESIGN, d, level),
              debrief: M.debriefText(d, level),
              next: (["walls", "windows", "air", null] as const).map((g) => M.nextStepText(d, level, g)),
              arrows: M.arrowFractions(r.loss, level),
              house: M.houseViewLabel(r.loss),
            },
          ];
        }),
      ),
    };
  }
  await expect(JSON.stringify(out, null, 1)).toMatchFileSnapshot("./__golden__/original-levels.json");
});
