// Shared SceneryStack pieces for the games' final builds (#17). Only what every game needs lives here.
import { Display, Font, Node, Rectangle, RichText, VBox } from "scenerystack/scenery";
import { Property } from "scenerystack/axon";
import { Checkbox, TextPushButton } from "scenerystack/sun";
import { askBeforeLosing, downloadText, type Recorder } from "./analytics";
import { lastInputWasKeyboard } from "./input";
import { LANGUAGE_T, RECORD_T } from "./strings";

export const FONT = "16px system-ui, sans-serif";
export const TINY = "13px system-ui, sans-serif";
export const INK = "#1c1917";
export const MUTED = "#57534e";
export const MAX_WIDTH = 760;
export const MARGIN = 16;

const wrapped: RichText[] = [];
const liveLines = new Set<RichText>();
const insets = new Map<RichText, number>(); // wrapped text that sits beside something, e.g. a checkbox's box

/** Visible, wrapping text that is also in the accessibility tree as the given tag. */
export function para(text: string, font = FONT, fill = INK, tagName = "p"): RichText {
  const t = new RichText(text, { font, fill, lineWrap: MAX_WIDTH, tagName, innerContent: text });
  wrapped.push(t);
  return t;
}

/** Marks lines that change after a choice as polite live regions; they stay in the accessibility tree while empty. */
export function live(...lines: RichText[]): void {
  for (const t of lines) {
    t.setPDOMAttribute("aria-live", "polite");
    liveLines.add(t);
  }
}

/** Sets drawn and accessible text together. Empty non-live lines leave the layout and the accessibility tree. */
export function setText(t: RichText, text: string): void {
  t.string = text;
  t.innerContent = text;
  if (!liveLines.has(t)) t.visible = text !== "";
}

/** A push button whose accessible element sits over the drawn button, so pointer tests and assistive tech find it. */
export const button = (label: string, listener: () => void): TextPushButton =>
  new TextPushButton(label, {
    font: new Font({ size: 16, family: "system-ui, sans-serif" }),
    accessibleName: label,
    positionInPDOM: true,
    listener,
  });

const TONES = {
  good: { ink: "#166534", fill: "#f0fdf4" },
  bad: { ink: "#991b1b", fill: "#fef2f2" },
  neutral: { ink: INK, fill: "#f5f5f4" },
} as const;
export type Tone = keyof typeof TONES;

/** A role=status line in a coloured box (the colour repeats what the text says). */
export function createStatus() {
  const box = new Rectangle(0, 0, MAX_WIDTH, 44, { cornerRadius: 6 });
  const text = new RichText("", { font: `bold ${FONT}`, tagName: "p", ariaRole: "status", lineWrap: MAX_WIDTH - 32 });
  return {
    node: new Node({ children: [box, text] }),
    set(value: string, tone: Tone, width: number) {
      text.string = value;
      text.innerContent = value;
      text.lineWrap = width - 32;
      text.fill = TONES[tone].ink;
      box.fill = TONES[tone].fill;
      box.setRect(0, 0, width, text.height + 24);
      text.left = 16;
      text.centerY = box.centerY;
    },
  };
}

/**
 * Mounts `content` in a responsive canvas Display with an accessibility tree, and re-fits it after every
 * requestLayout() and window resize: `onLayout(width)` runs first so the game can size its own parts.
 */
export function mount(content: Node, onLayout: (width: number) => void): { requestLayout: () => void } {
  content.x = MARGIN;
  content.y = 24;
  const root = new Node({
    renderer: "canvas", // no duplicate SVG text in the DOM; the accessible copy lives in the PDOM
    children: [content],
  });
  const display = new Display(root, { width: MAX_WIDTH + 2 * MARGIN, height: 720, backgroundColor: "#ffffff", accessibility: true });
  document.body.appendChild(display.domElement);
  // The positioned PDOM is position:fixed; a no-op transform makes the display its containing block, so it scrolls with the page.
  display.domElement.style.transform = "translateZ(0)";
  display.initializeEvents();

  const layout = () => {
    const w = Math.max(240, Math.min(MAX_WIDTH, window.innerWidth - 2 * MARGIN));
    for (const t of wrapped) t.lineWrap = w - (insets.get(t) ?? 0);
    onLayout(w);
    display.setWidthHeight(w + 2 * MARGIN, Math.ceil(content.bottom + 24));
    display.updateDisplay();
  };
  let pending = true; // any change can rewrap text, so re-fit the canvas height on the next frame
  window.addEventListener("resize", () => (pending = true));
  layout();
  display.updateOnRequestAnimationFrame(() => {
    if (pending) {
      pending = false;
      layout();
    }
  });
  return { requestLayout: () => (pending = true) };
}

/** The opt-in record controls (#18): an unchecked checkbox, and a download button shown only while recording. */
export function optInControls(rec: Recorder, filename: string, onChange: () => void): Node {
  askBeforeLosing(rec);
  const on = new Property(false);
  const download = button(RECORD_T.download, () => downloadText(filename, rec.toJSON()));
  download.visible = false;
  on.lazyLink((value) => {
    rec.setOn(value);
    download.visible = value;
    onChange();
  });
  const label = para(RECORD_T.optIn, FONT, INK, "span");
  insets.set(label, 32); // the checkbox's box and spacing sit left of the label
  label.lineWrap = MAX_WIDTH - 32;
  const box = new Checkbox(on, label, { accessibleName: RECORD_T.optIn, positionInPDOM: true });
  return new VBox({ align: "left", spacing: 8, children: [box, download] });
}

/** Link to this page in the other language (#31), in that language. */
// A function target navigates in this tab; a URL target would open a popup.
export const languageLink = (): RichText => {
  // One Enter on the link fires this twice; navigate once, so an unsaved record asks only once.
  let last = -Infinity;
  const go = () => {
    const now = performance.now();
    if (now - last > 500) location.assign(LANGUAGE_T.href);
    last = now;
  };
  const link = new RichText(`<a href="{{language}}">${LANGUAGE_T.label}</a>`, { font: FONT, links: { language: go }, linkFill: "#1d4ed8", tagName: "p" });
  link.setPDOMAttribute("lang", LANGUAGE_T.lang); // screen readers read the label in its own language
  return link;
};

/**
 * Call after a press. If a keyboard press hid or disabled the focused control (or focus was nowhere), focus moves to the
 * first usable node in `candidates`, so keyboard players keep their place. Same rule as the plain-DOM refocus.
 */
export function refocus(candidates: readonly Node[]): void {
  const usable = (n: Node) => n.enabled && n.getTrails().some((t) => t.isVisible());
  if (!lastInputWasKeyboard()) return; // pointer and touch presses leave focus alone
  const active = document.activeElement;
  if (active && active !== document.body && !candidates.some((n) => n.focused)) return; // focus is elsewhere on purpose
  if (candidates.some((n) => n.focused && usable(n))) return;
  candidates.find(usable)?.focus();
}

