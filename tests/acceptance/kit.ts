// Shared acceptance-test helpers for every game (#17): real keyboard and real pointer input, no test hooks.
//
// Pattern every game suite follows:
// - One suite runs against every build (loop over the builds; add a per-build driver only where input differs,
//   as Leaky House's radio groups do).
// - Expected text is a hand-written oracle copied from the spec's tables, never computed by the model under test,
//   and each value is checked against the raw formula outside the code before it goes in.
import { readFileSync } from "node:fs";
import { expect, type Page } from "@playwright/test";

/** Real keyboard: Tab until the button has focus, then Enter. */
export const keyboardPress = async (page: Page, label: string) => {
  const button = page.getByRole("button", { name: label, exact: true });
  for (let i = 0; !(await button.evaluate((b) => b === document.activeElement)); i++) {
    if (i > 40) throw new Error(`Tab never reached the button "${label}"`);
    await page.keyboard.press("Tab");
  }
  await page.keyboard.press("Enter");
};

/**
 * Real pointer click at the centre of the accessible element. In the SceneryStack build that element is
 * positioned over the drawn control (positionInPDOM) and ignores the pointer, so the click lands on the canvas.
 */
export const clickAt = async (page: Page, role: "radio" | "button" | "checkbox", label: string) => {
  const el = page.getByRole(role, { name: label, exact: true });
  await el.scrollIntoViewIfNeeded();
  const box = await el.boundingBox();
  if (!box) throw new Error(`no visible ${role}: ${label}`);
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
  const vp = page.viewportSize()!;
  // A real pointer can only click inside the viewport; an off-screen point means the overlay lost its control.
  if (x < 0 || y < 0 || x >= vp.width || y >= vp.height) throw new Error(`${label} is at (${x}, ${y}), outside the viewport`);
  await page.mouse.click(x, y);
};

/** Opt-in record (#18): unchecked by default; while recording, no request leaves the page; the download is JSON. */
export async function optInAndDownload(page: Page, play: () => Promise<void>): Promise<{ game: string; events: { event: string; detail: Record<string, unknown> }[] }> {
  const box = page.getByRole("checkbox", { name: "Record my choices on this device (nothing is sent anywhere)", exact: true });
  await expect(box).not.toBeChecked();
  await expect(page.getByRole("button", { name: "Download my record", exact: true })).toHaveCount(0);
  const requests: string[] = [];
  page.on("request", (r) => !r.url().startsWith("blob:") && requests.push(r.url()));
  await box.focus();
  await page.keyboard.press("Space");
  await expect(box).toBeChecked();
  await play();
  const [download] = await Promise.all([page.waitForEvent("download"), keyboardPress(page, "Download my record")]);
  const record = JSON.parse(readFileSync((await download.path())!, "utf8"));
  expect(requests).toEqual([]);
  await box.focus();
  await page.keyboard.press("Space");
  await expect(page.getByRole("button", { name: "Download my record", exact: true })).toHaveCount(0);
  return record;
}

/**
 * Ink drawn in the right page margin of every canvas (0 when nothing overflows). Canvas content that is wider than
 * the layout is clipped at the canvas edge without scrolling, so a scrollWidth check can't see it; this can.
 */
export const rightMarginInk = (page: Page, marginCss = 16): Promise<number> =>
  page.evaluate((margin) => {
    let ink = 0;
    for (const c of document.querySelectorAll("canvas")) {
      const ctx = c.getContext("2d");
      const scale = c.width / c.getBoundingClientRect().width || 1;
      const x0 = Math.floor(c.width - (margin - 2) * scale);
      if (!ctx || x0 >= c.width || c.height === 0) continue;
      const data = ctx.getImageData(x0, 0, c.width - x0, c.height).data;
      for (let i = 3; i < data.length; i += 4) if (data[i]! > 0) ink++;
    }
    return ink;
  }, marginCss);
