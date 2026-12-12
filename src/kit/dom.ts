// Shared plain-DOM pieces for the games' prototypes (#17).
import "./kit.css";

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
