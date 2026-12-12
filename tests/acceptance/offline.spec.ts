// #15: the one-file offline export plays from file:// with the network off, and carries no paths or analytics.
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { expect, test } from "@playwright/test";

const EXPORT = "leaky-house-offline.html";

test("offline export plays S2 by keyboard with no network and no machine paths or analytics", async ({ browser, baseURL }) => {
  let file = resolve(import.meta.dirname, "../../dist", EXPORT);
  if (process.env.PW_BASE_URL) {
    // Download the copy teachers get from the site, through the browser (it trusts the same certificates they do).
    const online = await browser.newPage();
    const res = await online.goto(new URL(EXPORT, baseURL).href);
    expect(res?.ok()).toBe(true);
    file = join(mkdtempSync(join(tmpdir(), "offline-")), EXPORT);
    writeFileSync(file, await res!.body());
    await online.close();
  }
  const html = readFileSync(file, "utf8");
  expect(html).not.toMatch(/<script[^>]*\ssrc=|<link[^>]*\shref=/); // one file: nothing loaded from elsewhere
  expect(html).not.toContain("Record my choices"); // the opt-in record (#18) is left out of the offline copy
  expect(html).not.toMatch(/\/Users\/|\/home\/[a-z]|[A-Z]:\\Users|gtag\(|google-analytics|googletagmanager|sendBeacon|plausible\.io|segment\.(io|com)/);

  const context = await browser.newContext({ offline: true });
  const page = await context.newPage();
  const network: string[] = [];
  page.on("request", (r) => /^https?:/.test(r.url()) && network.push(r.url()));
  page.on("websocket", (ws) => network.push(ws.url()));
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(pathToFileURL(file).href);
  for (const label of ["R-13", "Double pane", "Tight, 0.25 ACH"]) {
    const radio = page.getByRole("radio", { name: label, exact: true });
    await radio.focus();
    await page.keyboard.press("Space");
    await expect(radio).toBeChecked();
  }
  await expect(page.getByRole("status")).toHaveText(
    "Target met! Heating load 48.5 MMBtu/yr (target 60). Cost $14,000 of $15,000 budget.",
  );
  expect(network).toEqual([]);
  expect(errors).toEqual([]);
  await context.close();
});
