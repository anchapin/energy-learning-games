// SceneryStack build of Leaky House. All numbers and text come from the shared model (LH-8).
import { Property } from "scenerystack/axon";
import { Display, FlowBox, Font, HBox, Node, Rectangle, RichText, Text, VBox } from "scenerystack/scenery";
import { TextPushButton, VerticalAquaRadioButtonGroup } from "scenerystack/sun";
import {
  AIR_SEALING, breakdownLines, changeText, debriefText, DEFAULT_DESIGN, DISCLAIMER, evaluate, GLOSSARY, LEVELS,
  levelById, NEXT_STEP_QUESTION, nextStepSavings, nextStepText, outcomeText, parText, PREDICTION_QUESTION, type PathKey, predictionText, starsText, WALLS, WINDOWS,
  type AirId, type Design, type LevelId, type WallId, type WindowId,
} from "./model";

const FONT = "16px system-ui, sans-serif";
const COLORS = { walls: "#b45309", windows: "#2563eb", air: "#15803d", ink: "#1c1917", muted: "#57534e" };
const MAX_WIDTH = 760;
const MARGIN = 16;

// Visible, wrapping text that is also in the accessibility tree as the given tag.
const wrapped: RichText[] = [];
const para = (text: string, font = FONT, fill = COLORS.ink, tagName = "p") => {
  const t = new RichText(text, { font, fill, lineWrap: MAX_WIDTH, tagName, innerContent: text });
  wrapped.push(t);
  return t;
};

const levelProperty = new Property<LevelId>("denver");
const wallProperty = new Property<WallId>(DEFAULT_DESIGN.wall);
const windowProperty = new Property<WindowId>(DEFAULT_DESIGN.window);
const airProperty = new Property<AirId>(DEFAULT_DESIGN.air);

let previous: Design | null = null; // design before the last single change (LH-11); null at level start
let resetting = false;
const guessProperty = new Property<number | null>(null); // prediction (LH-13)
const nextGuessProperty = new Property<PathKey | null>(null); // next-upgrade prediction (LH-15)
const currentDesign = (): Design => ({ wall: wallProperty.value, window: windowProperty.value, air: airProperty.value });

// LH-2: every level starts with the existing house; the change line and prediction start over too.
levelProperty.lazyLink(() => {
  resetting = true;
  wallProperty.value = DEFAULT_DESIGN.wall;
  windowProperty.value = DEFAULT_DESIGN.window;
  airProperty.value = DEFAULT_DESIGN.air;
  resetting = false;
  previous = null;
  guessProperty.value = null;
});
for (const p of [levelProperty, wallProperty, windowProperty, airProperty] as Property<string>[]) p.lazyLink(() => (nextGuessProperty.value = null));
wallProperty.lazyLink((_v, old) => !resetting && (previous = { ...currentDesign(), wall: old }));
windowProperty.lazyLink((_v, old) => !resetting && (previous = { ...currentDesign(), window: old }));
airProperty.lazyLink((_v, old) => !resetting && (previous = { ...currentDesign(), air: old }));

const optionTexts = new Map<string, Node>(); // label -> drawn control, for the pointer test hook
const group = <T extends string>(name: string, property: Property<T>, options: readonly { id: T; label: string }[]) => {
  const heading = new Text(name, { font: `bold ${FONT}`, fill: COLORS.ink });
  const radios = new VerticalAquaRadioButtonGroup(
    property,
    options.map((o) => ({
      value: o.id,
      createNode: () => {
        const t = new Text(o.label, { font: FONT, fill: COLORS.ink });
        optionTexts.set(o.label, t);
        return t;
      },
      options: { accessibleName: o.label },
    })),
    { spacing: 6 },
  );
  radios.ariaLabel = name; // the group's accessibleName option does not label the role=radiogroup element (LH-1)
  return new VBox({ align: "left", spacing: 6, children: [heading, radios] });
};

// Groups wrap onto new rows on narrow screens (LH-9).
const controls = new FlowBox({
  orientation: "horizontal",
  wrap: true,
  spacing: 28,
  lineSpacing: 16,
  align: "top",
  justify: "left",
  children: [
    group("Level", levelProperty, LEVELS.map((l) => ({ id: l.id, label: l.name }))),
    group("Walls", wallProperty, WALLS),
    group("Windows", windowProperty, WINDOWS),
    group("Air sealing", airProperty, AIR_SEALING),
  ],
});

// Stacked heat-loss bar; the text lines below carry the same numbers (LH-3: not colour alone).
let BAR_W = MAX_WIDTH;
const BAR_H = 28;
const segments = (["walls", "windows", "air"] as const).map((k) => new Rectangle(0, 0, 0, BAR_H, { fill: COLORS[k] }));
const targetLine = new Rectangle(0, -6, 3, BAR_H + 12, { fill: COLORS.ink });
const barTrack = new Rectangle(0, 0, BAR_W, BAR_H, { fill: "#f5f5f4" });
const bar = new Node({ children: [barTrack, ...segments, targetLine] });

const swatchKeys = ["walls", "windows", "air", null] as const;
const breakdown = swatchKeys.map((k) => ({
  text: para(""),
  row: null as unknown as HBox,
  swatch: k ? new Rectangle(0, 0, 12, 12, { fill: COLORS[k] }) : new Rectangle(0, 0, 12, 12),
}));
breakdown.forEach((b) => (b.row = new HBox({ spacing: 8, children: [b.swatch, b.text] })));

const setText = (t: RichText, text: string) => {
  t.string = text;
  t.innerContent = text;
  t.visible = text !== ""; // hidden nodes leave the layout and the accessibility tree
};

// LH-13: predict before playing; never required.
const predictButtons = [1, 2, 3].map((n) => {
  const label = `${n} upgrade${n === 1 ? "" : "s"}`;
  const b = new TextPushButton(label, { font: new Font({ size: 16, family: "system-ui, sans-serif" }), accessibleName: label, listener: () => (guessProperty.value = n) });
  optionTexts.set(label, b);
  return b;
});
const predictFeedback = para("");
const predict = new VBox({
  align: "left",
  spacing: 8,
  children: [para(PREDICTION_QUESTION, `bold ${FONT}`), new HBox({ spacing: 8, children: predictButtons }), predictFeedback],
});
const nextQuestion = para("", `bold ${FONT}`);
const nextFeedback = para("");
const nextButtonRow = new HBox({
  spacing: 8,
  children: ([["walls", "Walls"], ["windows", "Windows"], ["air", "Air leaks"]] as const).map(([key, label]) => {
    const b = new TextPushButton(label, { font: new Font({ size: 16, family: "system-ui, sans-serif" }), accessibleName: label, listener: () => (nextGuessProperty.value = key) });
    optionTexts.set(label, b);
    return b;
  }),
});
const nextStep = new VBox({ align: "left", spacing: 8, children: [nextQuestion, nextButtonRow, nextFeedback] });
const par = para("", `bold ${FONT}`);
const change = para("", `italic ${FONT}`);
const starsLine = para("", `bold ${FONT}`, "#166534");
const debrief = para("");

const statusBox = new Rectangle(0, 0, MAX_WIDTH, 44, { cornerRadius: 6 });
const status = new RichText("", { font: `bold ${FONT}`, tagName: "p", ariaRole: "status", lineWrap: MAX_WIDTH - 32 });
const statusNode = new Node({ children: [statusBox, status] });

const content = new VBox({
      align: "left",
      spacing: 16,
      x: MARGIN,
      y: 24,
      children: [
        para("Leaky House", `bold 30px system-ui, sans-serif`, COLORS.ink, "h1"),
        new VBox({
          align: "left",
          children: [
            para("Bring the house's yearly heating load under the target without going over budget."),
            para("Heat escapes through walls, windows and air leaks: look at where it goes before you spend."),
          ],
        }),
        para("Terms", `bold ${FONT}`, COLORS.ink, "h2"),
        new VBox({ tagName: "ul", align: "left", spacing: 4, children: GLOSSARY.map((g) => para(g, "14px system-ui, sans-serif", COLORS.ink, "li")) }),
        predict,
        nextStep,
        par,
        controls,
        bar,
        new VBox({ align: "left", spacing: 4, children: breakdown.map((b) => b.row) }),
        para("The black line on the bar is the target.", "14px system-ui, sans-serif", COLORS.muted),
        change,
        statusNode,
        starsLine,
        debrief,
        para(DISCLAIMER, "13px system-ui, sans-serif", COLORS.muted),
      ],
    });
const root = new Node({
  renderer: "canvas", // no duplicate SVG text in the DOM; the accessible copy lives in the PDOM
  children: [content],
});

function render() {
  const level = levelById(levelProperty.value);
  const d = currentDesign();
  const r = evaluate(d, level);
  const anyStep = Object.keys(nextStepSavings(d, level)).length > 0;
  setText(nextQuestion, anyStep ? NEXT_STEP_QUESTION : nextStepText(d, level, null));
  nextButtonRow.visible = anyStep;
  setText(nextFeedback, anyStep && nextGuessProperty.value ? nextStepText(d, level, nextGuessProperty.value) : "");
  setText(par, parText(level));
  setText(change, changeText(previous, d, level));
  setText(starsLine, starsText(r, level));
  setText(debrief, debriefText(d, level));
  setText(predictFeedback, guessProperty.value === null ? "" : predictionText(level, guessProperty.value));
  const max = evaluate(DEFAULT_DESIGN, level).loss.total; // fixed scale per level so the target line stays put
  let x = 0;
  (["walls", "windows", "air"] as const).forEach((k, i) => {
    const w = (BAR_W * r.loss[k]) / max;
    segments[i]!.setRect(x, 0, w, BAR_H);
    x += w;
  });
  targetLine.x = (BAR_W * level.target) / max;
  breakdownLines(r.loss).forEach((line, i) => {
    breakdown[i]!.text.string = line;
    breakdown[i]!.text.innerContent = line;
  });
  const text = outcomeText(r, level);
  const win = r.outcome === "win";
  status.string = text;
  status.innerContent = text;
  status.fill = win ? "#166534" : "#991b1b";
  statusBox.fill = win ? "#f0fdf4" : "#fef2f2";
  statusBox.setRect(0, 0, BAR_W, status.height + 24);
  status.left = 16;
  status.centerY = statusBox.centerY;
}
let layoutPending = true; // any change can rewrap the status text, so re-fit the canvas height next frame
for (const p of [levelProperty, wallProperty, windowProperty, airProperty, guessProperty, nextGuessProperty] as Property<unknown>[]) {
  p.lazyLink(() => {
    render();
    layoutPending = true;
  });
}
render();

const display = new Display(root, { width: MAX_WIDTH + 2 * MARGIN, height: 720, backgroundColor: "#ffffff", accessibility: true });
document.body.appendChild(display.domElement);
display.initializeEvents();

// Fit the layout to the window width (LH-9): wrap text and groups, resize the bar.
function layout() {
  const w = Math.max(240, Math.min(MAX_WIDTH, window.innerWidth - 2 * MARGIN));
  BAR_W = w;
  barTrack.setRect(0, 0, w, BAR_H);
  for (const t of wrapped) t.lineWrap = w;
  status.lineWrap = w - 32;
  controls.preferredWidth = w;
  render();
  display.setWidthHeight(w + 2 * MARGIN, Math.ceil(content.bottom + 24));
  display.updateDisplay();
}
window.addEventListener("resize", () => (layoutPending = true));
layout();
display.updateOnRequestAnimationFrame(() => {
  if (layoutPending) {
    layoutPending = false;
    layout();
  }
});

// Test hook: page coordinates of a drawn option label, so a real pointer click can land on it.
(window as unknown as Record<string, unknown>).leakyHouse = {
  centerOf(label: string) {
    const node = optionTexts.get(label);
    if (!node) throw new Error(`No drawn option: ${label}`);
    const c = node.localToGlobalPoint(node.localBounds.center);
    const rect = display.domElement.getBoundingClientRect();
    return { x: rect.left + c.x, y: rect.top + c.y };
  },
};
