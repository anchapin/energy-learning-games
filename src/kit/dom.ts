// Shared plain-DOM pieces for the games' prototypes (#17).
import "./kit.css";
import { LANGUAGE_T, RECORD_T } from "./strings";
import { askBeforeLosing, downloadText, type Recorder } from "./analytics";
import { lastInputWasKeyboard } from "./input";

export const $ = (id: string): HTMLElement => {
  const el = document.getElementById(id);
  if (!el) throw new Error(`No element #${id}`);
  return el;
};

/** Fills `container` (styled .button-row) with native buttons, one per item. */
export function buttonRow(container: HTMLElement, items: readonly { label: string; onPress: () => void }[]): HTMLButtonElement[] {
  container.classList.add("button-row");
  const buttons = items.map(({ label, onPress }) => {
    const b = Object.assign(document.createElement("button"), { type: "button", textContent: label });
    b.addEventListener("click", onPress);
    return b;
  });
  container.replaceChildren(...buttons);
  return buttons;
}

export type Tone = "good" | "bad" | "neutral";
/** Sets a role=status element's text and tone (the colour repeats what the text says). */
export function setStatus(el: HTMLElement, text: string, tone: Tone): void {
  el.textContent = text;
  el.dataset.tone = tone;
}

/** The opt-in record controls (#18): an unchecked checkbox, and a download button shown only while recording. */
export function optInControls(container: HTMLElement, rec: Recorder, filename: string): void {
  const box = Object.assign(document.createElement("input"), { type: "checkbox", checked: false });
  const label = document.createElement("label");
  label.append(box, ` ${RECORD_T.optIn}`);
  const row = document.createElement("div");
  buttonRow(row, [{ label: RECORD_T.download, onPress: () => downloadText(filename, rec.toJSON()) }]);
  row.hidden = true;
  box.addEventListener("change", () => {
    rec.setOn(box.checked);
    row.hidden = !box.checked;
  });
  container.replaceChildren(label, row);
  askBeforeLosing(rec);
}

/** Link to this page in the other language (#31), in that language. */
export function languageLink(container: HTMLElement): void {
  const a = Object.assign(document.createElement("a"), { href: LANGUAGE_T.href, textContent: LANGUAGE_T.label, lang: LANGUAGE_T.lang });
  container.replaceChildren(a);
}

/**
 * Call after a press. If a keyboard press hid or disabled the focused control, focus moves to the first usable control in
 * `candidates`, so keyboard players keep their place instead of starting again from the top of the page.
 */
export function refocus(candidates: readonly (HTMLElement | null)[]): void {
  const usable = (el: Element | null): el is HTMLElement =>
    el instanceof HTMLElement && el !== document.body && !(el as HTMLButtonElement).disabled && el.getClientRects().length > 0;
  if (lastInputWasKeyboard() && !usable(document.activeElement)) candidates.find(usable)?.focus();
}

