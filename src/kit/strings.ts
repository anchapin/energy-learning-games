// Player-facing strings shared by every game's controls (#31), one table per control so a build that leaves a
// control out (the offline copy has no record) leaves its text out too.
import { pick } from "./locale";

const recordEn = {
  optIn: "Record my choices on this device (nothing is sent anywhere)",
  download: "Download my record",
};
const recordEs: typeof recordEn = {
  optIn: "Guardar mis elecciones en este dispositivo (no se envía nada a ningún lado)",
  download: "Descargar mi registro",
};
/** The opt-in record controls (#18). */
export const RECORD_T = /* @__PURE__ */ pick({ en: recordEn, es: recordEs });

// Link to the page in the other language; its text is in that language.
const languageEn = { label: "Español", href: "?locale=es", lang: "es" };
const languageEs: typeof languageEn = { label: "English", href: "?locale=en", lang: "en" };
export const LANGUAGE_T = /* @__PURE__ */ pick({ en: languageEn, es: languageEs });
