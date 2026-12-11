// SceneryStack build of Leaky House. All numbers and text come from the shared model (LH-8).
import { Property } from "scenerystack/axon";
import { Display, FlowBox, Font, HBox, Node, Path, Rectangle, RichText, Text, VBox } from "scenerystack/scenery";
import { Shape } from "scenerystack/kite";
import { Vector2 } from "scenerystack/dot";
import { ArrowNode } from "scenerystack/scenery-phet";
import { Checkbox, TextPushButton, VerticalAquaRadioButtonGroup } from "scenerystack/sun";
import {
  AIR_SEALING, arrowFractions, breakdownLines, changeText, DATA_SOURCES_URL, houseViewLabel, debriefText, DEFAULT_DESIGN, DISCLAIMER, evaluate, GLOSSARY, LEVELS,
  levelById, NEXT_STEP_QUESTION, nextStepSavings, nextStepText, outcomeText, parText, PREDICTION_QUESTION, type PathKey, predictionText, starsText, WALLS, WINDOWS,
  type AirId, type Design, type LevelId, type WallId, type WindowId,
} from "./model";
import { cueFor, playCue, soundOnByDefault } from "./sound";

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

const group = <T extends string>(name: string, property: Property<T>, options: readonly { id: T; label: string }[]) => {
  const heading = new Text(name, { font: `bold ${FONT}`, fill: COLORS.ink });
  const radios = new VerticalAquaRadioButtonGroup(
    property,
    options.map((o) => ({
      value: o.id,
      createNode: () => {
        return new Text(o.label, { font: FONT, fill: COLORS.ink });
      },
      // Accessible element sits over the drawn control, so tests and assistive tech find it where it is drawn (L13).
      options: { accessibleName: o.label, positionInPDOM: true },
    })),
    { spacing: 6 },
  );
  radios.ariaLabel = name; // the group's accessibleName option does not label the role=radiogroup element (LH-1)
  return new VBox({ align: "left", spacing: 6, children: [heading, radios] });
};

// Sound (LH-19): one cue per choice; a level switch sets several properties, so batch them in a microtask.
const soundProperty = new Property(soundOnByDefault(matchMedia("(prefers-reduced-motion: reduce)").matches));
const outcomeNow = () => evaluate(currentDesign(), levelById(levelProperty.value)).outcome;
let cuedOutcome = outcomeNow();
let cuePending = false;
for (const p of [levelProperty, wallProperty, windowProperty, airProperty] as Property<string>[]) {
  p.lazyLink(() => {
    if (cuePending) return;
    cuePending = true;
    queueMicrotask(() => {
      cuePending = false;
      const now = outcomeNow();
      if (soundProperty.value) playCue(cueFor(cuedOutcome, now));
      cuedOutcome = now;
    });
  });
}
const soundToggle = new Checkbox(soundProperty, new Text("Sound", { font: FONT, fill: COLORS.ink }), {
  accessibleName: "Sound",
  positionInPDOM: true,
});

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

// House view (LH-17): same geometry as the prototype's SVG. Arrow length = fraction × ARROW_MAX.
const ARROW_MAX = 85;
const HOUSE_TOP = 95;
const ARROWS = {
  walls: { x: 90, y: HOUSE_TOP + 95, dx: -1, dy: 0 },
  windows: { x: 215, y: HOUSE_TOP + 97.5, dx: 1, dy: 0 },
  air: { x: 160, y: HOUSE_TOP, dx: 0, dy: -1 },
} as const;
const houseArrows = (Object.keys(ARROWS) as (keyof typeof ARROWS)[]).map((k) => {
  const a = ARROWS[k];
  return { k, a, node: new ArrowNode(a.x, a.y, a.x + a.dx, a.y + a.dy, { fill: COLORS[k], stroke: null, headHeight: 16, headWidth: 22, tailWidth: 9 }) };
});
const houseView = new Node({
  tagName: "div",
  positionInPDOM: true,
  ariaRole: "img",
  children: [
    new Path(Shape.polygon([new Vector2(80, HOUSE_TOP + 60), new Vector2(160, HOUSE_TOP), new Vector2(240, HOUSE_TOP + 60)]), { fill: "#a8a29e" }),
    new Rectangle(90, HOUSE_TOP + 60, 140, 110, { fill: "#e7e5e4", stroke: COLORS.ink }),
    new Rectangle(175, HOUSE_TOP + 80, 40, 35, { fill: "#bfdbfe", stroke: COLORS.ink }),
    new Rectangle(115, HOUSE_TOP + 120, 30, 50, { fill: "#78716c" }),
    ...houseArrows.map((h) => h.node),
  ],
});

const swatchKeys = ["walls", "windows", "air", null] as const;
const breakdown = swatchKeys.map((k) => ({
  text: para(""),
  row: null as unknown as HBox,
  swatch: k ? new Rectangle(0, 0, 12, 12, { fill: COLORS[k] }) : new Rectangle(0, 0, 12, 12),
}));
breakdown.forEach((b) => (b.row = new HBox({ spacing: 8, children: [b.swatch, b.text] })));

const liveLines = new Set<RichText>();
const setText = (t: RichText, text: string) => {
  t.string = text;
  t.innerContent = text;
  // Hidden nodes leave the layout and the accessibility tree; live regions must stay so their first text is announced.
  if (!liveLines.has(t)) t.visible = text !== "";
};

// LH-13: predict before playing; never required.
const predictButtons = [1, 2, 3].map((n) => {
  const label = `${n} upgrade${n === 1 ? "" : "s"}`;
  return new TextPushButton(label, {
    font: new Font({ size: 16, family: "system-ui, sans-serif" }),
    accessibleName: label,
    positionInPDOM: true,
    listener: () => (guessProperty.value = n),
  });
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
    return new TextPushButton(label, {
      font: new Font({ size: 16, family: "system-ui, sans-serif" }),
      accessibleName: label,
      positionInPDOM: true,
      listener: () => (nextGuessProperty.value = key),
    });
  }),
});
const nextStep = new VBox({ align: "left", spacing: 8, children: [nextQuestion, nextButtonRow, nextFeedback] });
const par = para("", `bold ${FONT}`);
const change = para("", `italic ${FONT}`);
const starsLine = para("", `bold ${FONT}`, "#166534");
const debrief = para("");
// LH-18: lines that change after a choice are announced without moving focus.
for (const t of [change, starsLine, debrief, predictFeedback, nextFeedback, nextQuestion]) {
  t.setPDOMAttribute("aria-live", "polite");
  liveLines.add(t);
}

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
        soundToggle,
        para("Terms", `bold ${FONT}`, COLORS.ink, "h2"),
        new VBox({ tagName: "ul", align: "left", spacing: 4, children: GLOSSARY.map((g) => para(g, "14px system-ui, sans-serif", COLORS.ink, "li")) }),
        predict,
        nextStep,
        par,
        controls,
        bar,
        new VBox({ align: "left", spacing: 4, children: breakdown.map((b) => b.row) }),
        para("The black line on the bar is the target.", "14px system-ui, sans-serif", COLORS.muted),
        houseView,
        change,
        statusNode,
        starsLine,
        debrief,
        para(DISCLAIMER, "13px system-ui, sans-serif", COLORS.muted),
        new RichText('<a href="{{sources}}">Data sources</a>', {
          font: "13px system-ui, sans-serif",
          links: { sources: DATA_SOURCES_URL },
          linkFill: "#1d4ed8",
          tagName: "p",
        }),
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
  const f = arrowFractions(r.loss, level);
  for (const h of houseArrows) {
    const len = ARROW_MAX * f[h.k];
    h.node.setTailAndTip(h.a.x, h.a.y, h.a.x + h.a.dx * len, h.a.y + h.a.dy * len);
  }
  houseView.ariaLabel = houseViewLabel(r.loss);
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
// The positioned PDOM is position:fixed; a no-op transform makes the display its containing block, so it scrolls with the page.
display.domElement.style.transform = "translateZ(0)";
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
