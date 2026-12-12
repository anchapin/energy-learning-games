// Shared acceptance-test helpers for every game (#17): real keyboard and real pointer input, no test hooks.
import type { Page } from "@playwright/test";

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
