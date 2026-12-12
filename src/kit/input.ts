// Whether the last input was the keyboard: refocus moves focus only then, so pointer and touch presses never scroll the page.
let keyboard = false;
globalThis.addEventListener?.("keydown", () => (keyboard = true), true);
globalThis.addEventListener?.("pointerdown", () => (keyboard = false), true);
export const lastInputWasKeyboard = (): boolean => keyboard;
