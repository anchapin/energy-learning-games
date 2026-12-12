// Shared acceptance-test helpers for every game (#17): real keyboard and real pointer input, no test hooks.
//
// Pattern every game suite follows:
// - One suite runs against every build (loop over the builds; add a per-build driver only where input differs,
//   as Leaky House's radio groups do).
// - Expected text is a hand-written oracle copied from the spec's tables, never computed by the model under test,
//   and each value is checked against the raw formula outside the code before it goes in.
import { readFileSync } from "node:fs";
import { expect, type Locator, type Page } from "@playwright/test";

/** Real keyboard: Tab until the button has focus, then Enter. */
export const keyboardPress = async (page: Page, label: string) => {
  const button = page.getByRole("button", { name: label, exact: true });
  for (let i = 0; !(await button.evaluate((b) => b === document.activeElement)); i++) {
    if (i > 40) throw new Error(`Tab never reached the button "${label}"`);
    await page.keyboard.press("Tab");
  }
  await page.keyboard.press("Enter");
  // A press that hides or disables its own button must move focus to a usable control: not the page, a disabled button or a hidden one.
  const usable = () =>
    page.evaluate(() => {
      const a = document.activeElement as HTMLButtonElement | null;
      return !!a && a !== document.body && !a.disabled && a.getAttribute("aria-disabled") !== "true" && a.getClientRects().length > 0;
    });
  await expect.poll(usable, { message: `focus lost after pressing "${label}"` }).toBe(true);
};

/**
 * Real pointer click at the centre of the accessible element. In the SceneryStack build that element is
 * positioned over the drawn control (positionInPDOM) and ignores the pointer, so the click lands on the canvas.
 */
/** `root` narrows the search, e.g. to one radio group when several groups share option names. */
export const clickAt = async (page: Page, role: "radio" | "button" | "checkbox", label: string, root: Page | Locator = page) => {
  const el = root.getByRole(role, { name: label, exact: true });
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

/** Count of painted canvas pixels inside a viewport rectangle (CSS px). Canvas content is in no DOM box, so this is how tests see it. */
export const inkIn = (page: Page, rect: { x: number; y: number; width: number; height: number }): Promise<number> =>
  page.evaluate((r) => {
    let ink = 0;
    for (const c of document.querySelectorAll("canvas")) {
      const ctx = c.getContext("2d");
      const b = c.getBoundingClientRect();
      if (!ctx || b.width === 0) continue;
      const s = c.width / b.width;
      const x0 = Math.max(0, Math.floor((r.x - b.left) * s)), y0 = Math.max(0, Math.floor((r.y - b.top) * s));
      const x1 = Math.min(c.width, Math.ceil((r.x + r.width - b.left) * s)), y1 = Math.min(c.height, Math.ceil((r.y + r.height - b.top) * s));
      if (x1 <= x0 || y1 <= y0) continue;
      const data = ctx.getImageData(x0, y0, x1 - x0, y1 - y0).data;
      for (let i = 3; i < data.length; i += 4) if (data[i]! > 0) ink++;
    }
    return ink;
  }, rect);

/**
 * Ink in the right page margin (0 when nothing overflows). Canvas content wider than the layout is clipped at the
 * canvas edge without scrolling, so a scrollWidth check can't see it; this can.
 */
export const rightMarginInk = async (page: Page, marginCss = 16): Promise<number> => {
  const { w, h } = await page.evaluate(() => ({ w: window.innerWidth, h: window.innerHeight }));
  return inkIn(page, { x: w - marginCss + 2, y: 0, width: marginCss - 2, height: h });
};

/** The opt-in checkbox's label is painted (ink right of the box) and nothing spills into the right margin. */
export async function expectOptInFits(page: Page): Promise<void> {
  const record = page.getByRole("checkbox", { name: /^Record my choices/ });
  await record.scrollIntoViewIfNeeded();
  await record.focus();
  await page.keyboard.press("Space");
  if ((await page.locator("canvas").count()) === 0) {
    // DOM build: the label is real text, so its box can be checked directly.
    const label = page.getByText("Record my choices on this device (nothing is sent anywhere)", { exact: true });
    await expect(label).toBeVisible();
    const lb = (await label.boundingBox())!;
    expect(lb.x + lb.width).toBeLessThanOrEqual(await page.evaluate(() => window.innerWidth));
    return;
  }
  const bb = (await record.boundingBox())!;
  await expect.poll(() => inkIn(page, { x: bb.x + 32, y: bb.y, width: bb.width - 32, height: bb.height })).toBeGreaterThan(200);
  await expect.poll(() => rightMarginInk(page)).toBe(0);
}

/** Resize to a narrow screen and wait until the page has laid itself out for it (a canvas has shrunk to fit). */
export async function narrowViewport(page: Page, width = 360): Promise<void> {
  await page.setViewportSize({ width, height: 800 });
  await expect
    .poll(() => page.evaluate((w) => [...document.querySelectorAll("canvas")].every((c) => c.getBoundingClientRect().width <= w), width))
    .toBe(true);
}

/** Every radio, button and checkbox lies fully inside the viewport's width (nothing clipped at either edge). */
export async function expectControlsOnScreen(page: Page, width = 360): Promise<void> {
  for (const role of ["radio", "button", "checkbox"] as const) {
    for (const el of await page.getByRole(role).all()) {
      const bb = await el.boundingBox();
      if (!bb) continue; // hidden
      const name = `${role} ${(await el.getAttribute("aria-label")) ?? (await el.textContent())}`;
      expect(bb.x, name).toBeGreaterThanOrEqual(0);
      expect(bb.x + bb.width, name).toBeLessThanOrEqual(width);
    }
  }
}
