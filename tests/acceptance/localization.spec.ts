// Acceptance for specs/localization.md (#31) on every build: Spanish by ?locale=es, a working language link, Spanish play.
import { expect, test, type Page } from "@playwright/test";
import { clickAt, expectControlsOnScreen, narrowViewport } from "./kit";

const GAMES = [
  {
    path: "leaky-house/",
    en: "Leaky House",
    es: "Casa con fugas",
    status: /^Todavía hay demasiadas fugas\. Carga de calefacción [\d.]+ MMBtu\/año \(meta 60\)\. Costo \$0 de \$15,000 de presupuesto\.$/,
    choose: { role: "radio" as const, name: "R-13" },
    after: /^Paredes \(R-13\): \$4,000 más, ahorra [\d.]+ MMBtu\/año: \$[\d,]+ por MMBtu\/año ahorrado\.$/,
  },
  {
    path: "fast-or-right/",
    en: "Fast or Right?",
    es: "¿Rápido o correcto?",
    status: /^Elige cómo responder esta pregunta\.$/,
    choose: { role: "button" as const, name: "Usar el sustituto, con confianza" },
    after: /^Sustituto: 16\.2 MMBtu\/año\. Simulación completa: 16\.1 MMBtu\/año\. 0\.6% de diferencia, dentro del 10%\. Con confianza y correcto: \+10 puntos\.$/,
  },
  {
    path: "rated-performance/",
    en: "Rated Performance",
    es: "Desempeño calificado",
    status: /^0 de 5 puntos\. Propuesto 64\.0 MMBtu\/año frente a la línea base 64\.0: 0\.0% mejor\. Costo \$0 de \$6,000 de presupuesto\.$/,
    choose: { role: "radio" as const, name: "COP 3.0 (+$2,500)" },
    after: /^0 de 5 puntos\. Propuesto 59\.9 MMBtu\/año frente a la línea base 64\.0: 6\.4% mejor|^1 de 5 puntos\. /,
  },
  {
    path: "retrofit-plan/",
    en: "Retrofit plan",
    es: "Plan de mejoras",
    status: /^Año 1 de 3\. Dinero disponible: \$6,000\. Factura con las mejoras de este año: \$1,458 al año\.$/,
    choose: { role: "button" as const, name: "Paredes: R-13 (+$4,000)" },
    after: /^Año 1 de 3\. Dinero disponible: \$2,000\. Factura con las mejoras de este año: \$1,277 al año\.$/,
  },
  {
    path: "balance-point/",
    en: "Balance Point",
    es: "Punto de equilibrio",
    status: /^Punto de equilibrio 23\.7°F\. Horas frías en 25 años: 36,511\. Año promedio: 7,930 kWh, \$1,225\. Costo a 15 años \$29,375\. Todavía no es el menor costo sin horas frías\.$/,
    choose: { role: "radio" as const, name: "10 kW ($1,500)" },
    after: /^Punto de equilibrio 23\.7°F\. Horas frías en 25 años: 2\. Año promedio: 11,281 kWh, \$1,743\. Costo a 15 años \$38,645\. Todavía no es el menor costo sin horas frías\.$/,
  },
  {
    path: "peak-shaver/",
    en: "Peak Shaver",
    es: "Recorta el pico",
    status: /^Energía \$2,756\. Demanda en horas pico \$1,041 \(69\.4 kW a las 18:00\)\. Demanda máxima del día \$347 \(69\.4 kW a las 18:00\)\. Factura mensual \$4,144\. Todavía no es la factura más baja\.$/,
    choose: { role: "radio" as const, name: "Aplanar 16:00–21:00" },
    after: /^Energía \$2,598\. Demanda en horas pico \$741 \(49\.4 kW a las 18:00\)\. Demanda máxima del día \$247 \(49\.4 kW a las 18:00\)\. Factura mensual \$3,586\. Todavía no es la factura más baja\.$/,
  },
  {
    path: "setback-showdown/",
    en: "Setback Showdown",
    es: "Duelo de termostatos",
    status: /^Factura de gas de enero \$145, igual que sin reducción\. Horas frías con la familia despierta: 0\.0\. Todavía no es la factura más baja sin horas frías\.$/,
    choose: { role: "radio" as const, name: "Bomba de calor con resistencias de respaldo" },
    after: /^Factura de electricidad de enero \$235, igual que sin reducción\. Horas frías con la familia despierta: 0\.0\. Resistencias encendidas 0\.0 horas\. La factura más baja sin horas frías, con \$2 de margen: la encontraste\.$/,
  },
  {
    path: "fault-finder/",
    en: "Fault Finder",
    es: "Buscafallas",
    status: /^Diagnósticos correctos: 0 de 4\. Correctos al primer intento: 0\.$/,
    choose: { role: "radio" as const, name: "Calefacción y enfriamiento a la vez", within: "Manejadora 1: Diagnóstico" },
    after: /^Diagnósticos correctos: 1 de 4\. Correctos al primer intento: 1\.$/,
  },
  {
    path: "air-loop-builder/",
    en: "Air Loop Builder",
    es: "Constructor de sistemas de aire",
    status: /^Tres días típicos cuestan \$76\.43: enfriamiento \$30\.00, calefacción \$22\.93, ventilador \$23\.50\. Horas-zona fuera de 70–75°F: 0 de 108\. Todavía no es el costo más bajo con todas las zonas cómodas\.$/,
    choose: { role: "radio" as const, name: "VAV con recalentamiento" },
    after: /^Tres días típicos cuestan \$51\.06: enfriamiento \$20\.68, calefacción \$10\.55, ventilador \$19\.83\. Horas-zona fuera de 70–75°F: 0 de 108\. Todavía no es el costo más bajo con todas las zonas cómodas\.$/,
  },
  {
    path: "portfolio-standard/",
    en: "Portfolio Standard",
    es: "Estándar de cartera",
    status: /^Periodo 1 de 3 \(años 1–3\)\. Dinero disponible: \$2,000,000\. Límite: 90% del consumo inicial de energía de cada edificio\. Facturas de \$446,974 y multas de \$754,000 al año con lo elegido en este periodo\.$/,
    choose: { role: "button" as const, name: "Oficina en Atlanta: puesta a punto (+$50,000)" },
    after: /^Periodo 1 de 3 \(años 1–3\)\. Dinero disponible: \$1,950,000\. Límite: 90% del consumo inicial de energía de cada edificio\. Facturas de \$430,601 y multas de \$594,000 al año con lo elegido en este periodo\.$/,
  },
];
const BUILDS = [
  { name: "prototype", dir: "prototype/", canvas: false },
  { name: "scenerystack", dir: "sim/", canvas: true },
];

/** Real keyboard: Tab until the link has focus, then Enter. */
async function keyboardFollow(page: Page, name: string) {
  const link = page.getByRole("link", { name, exact: true });
  for (let i = 0; !(await link.evaluate((l) => l === document.activeElement)); i++) {
    if (i > 40) throw new Error(`Tab never reached the link "${name}"`);
    await page.keyboard.press("Tab");
  }
  await Promise.all([page.waitForURL(/locale=/), page.keyboard.press("Enter")]);
}

/** Tab to the link and press Enter, without waiting for navigation. */
async function keyboardFollowNoWait(page: Page, name: string) {
  const link = page.getByRole("link", { name, exact: true });
  for (let i = 0; !(await link.evaluate((l) => l === document.activeElement)); i++) {
    if (i > 60) throw new Error(`Tab never reached the link "${name}"`);
    await page.keyboard.press("Tab");
  }
  await page.keyboard.press("Enter");
}

for (const game of GAMES) {
  for (const build of BUILDS) {
    test.describe(`${build.name} ${game.en}`, () => {
      const errors: string[] = [];
      test.beforeEach(({ page }) => {
        errors.length = 0;
        page.on("pageerror", (e) => errors.push(e.message));
      });
      test.afterEach(() => expect(errors).toEqual([]));

      test("L-2/L-4 ?locale=es shows Spanish, and play stays in Spanish", async ({ page }) => {
        await page.goto(`${build.dir}${game.path}?locale=es`);
        await expect(page.locator("html")).toHaveAttribute("lang", "es");
        await expect(page.getByRole("heading", { level: 1, name: game.es, exact: true })).toBeVisible();
        await expect(page).toHaveTitle(build.canvas ? game.es : `${game.es} (prototipo)`);
        await expect(page.getByRole("status")).toHaveText(game.status);
        const root = "within" in game.choose ? page.getByRole("radiogroup", { name: game.choose.within, exact: true }) : page;
        if (game.choose.role === "button" && build.canvas) await clickAt(page, "button", game.choose.name);
        else if (game.choose.role === "button") await page.getByRole("button", { name: game.choose.name, exact: true }).click();
        else if (build.canvas) await clickAt(page, "radio", game.choose.name, root);
        else await root.getByText(game.choose.name, { exact: true }).click();
        const target = game.path === "leaky-house/" ? page.getByText(game.after) : page.getByRole("status");
        await expect(target).toHaveText(game.after);
      });

      test("Spanish at 360 px: no sideways scroll, every control on screen", async ({ page }) => {
        await page.goto(`${build.dir}${game.path}?locale=es`);
        await expect(page.getByRole("status")).not.toBeEmpty();
        await narrowViewport(page, 360);
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
        await expectControlsOnScreen(page, 360);
        // expectControlsOnScreen skips controls with no box, so also require the game's first control to be laid out.
        const root = "within" in game.choose ? page.getByRole("radiogroup", { name: game.choose.within, exact: true }) : page;
        const control = root.getByRole(game.choose.role, { name: game.choose.name, exact: true });
        await control.scrollIntoViewIfNeeded();
        expect(await control.boundingBox()).not.toBeNull();
      });

      test("L-3 the language link switches both ways by keyboard", async ({ page }) => {
        await page.goto(`${build.dir}${game.path}`);
        await expect(page.locator("html")).toHaveAttribute("lang", "en");
        const spanishLang = await page.getByRole("link", { name: "Español", exact: true }).evaluate((l) => l.closest("[lang]")!.getAttribute("lang"));
        expect(spanishLang).toBe("es"); // read in its own language by screen readers
        await keyboardFollow(page, "Español");
        await expect(page.getByRole("heading", { level: 1, name: game.es, exact: true })).toBeVisible();
        await keyboardFollow(page, "English");
        await expect(page.getByRole("heading", { level: 1, name: game.en, exact: true })).toBeVisible();
        await expect(page.locator("html")).toHaveAttribute("lang", "en");
      });

      test("L-3 switching language asks before dropping an unsaved record (regression)", async ({ page }) => {
        test.skip(game.path === "rated-performance/" || game.path === "retrofit-plan/" || game.path === "portfolio-standard/" || game.path === "balance-point/" || game.path === "peak-shaver/" || game.path === "setback-showdown/" || game.path === "fault-finder/" || game.path === "air-loop-builder/", "this game has no record");
        await page.goto(`${build.dir}${game.path}`);
        await expect(page.getByRole("status")).not.toBeEmpty();
        const box = page.getByRole("checkbox", { name: "Record my choices on this device (nothing is sent anywhere)", exact: true });
        await box.focus();
        await page.keyboard.press("Space");
        if (game.choose.role === "button" && build.canvas) await clickAt(page, "button", "Run full simulation");
        else if (game.choose.role === "button") await page.getByRole("button", { name: "Run full simulation", exact: true }).click();
        else if (build.canvas) await clickAt(page, "radio", "R-13");
        else await page.getByText("R-13", { exact: true }).click();
        const dialogs: string[] = [];
        page.on("dialog", (d) => {
          dialogs.push(d.type());
          void d.dismiss(); // stay on the page
        });
        await keyboardFollowNoWait(page, "Español");
        await expect.poll(() => dialogs).toEqual(["beforeunload"]);
        await expect(page.locator("html")).toHaveAttribute("lang", "en");
      });

      test("L-3 the language link switches by pointer", async ({ page }) => {
        await page.goto(`${build.dir}${game.path}`);
        if (build.canvas) {
          // The link is drawn on the canvas: click the first pixel of its link colour (#1d4ed8), which is the language link under the title.
          await expect(page.getByRole("status")).not.toBeEmpty();
          const at = await page.evaluate(() => {
            const c = document.querySelector("canvas")!;
            const ctx = c.getContext("2d")!;
            const scale = c.width / c.getBoundingClientRect().width;
            const { data, width, height } = ctx.getImageData(0, 0, c.width, Math.min(c.height, Math.round(200 * scale)));
            for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
              const i = (y * width + x) * 4;
              if (data[i] === 0x1d && data[i + 1] === 0x4e && data[i + 2] === 0xd8) {
                const r = c.getBoundingClientRect();
                return { x: r.left + x / scale + 2, y: r.top + y / scale + 2 };
              }
            }
            return null;
          });
          if (!at) throw new Error("no link-coloured pixel near the top of the canvas");
          await Promise.all([page.waitForURL(/locale=es/), page.mouse.click(at.x, at.y)]);
        } else {
          await page.getByRole("link", { name: "Español", exact: true }).click();
        }
        await expect(page.getByRole("heading", { level: 1, name: game.es, exact: true })).toBeVisible();
      });
    });
  }
}
