// SceneryStack build of Leaky House. All numbers and text come from the shared model (LH-8).
import { Property } from "scenerystack/axon";
import { FlowBox, HBox, Node, Path, Rectangle, RichText, Text, VBox } from "scenerystack/scenery";
import { Shape } from "scenerystack/kite";
import { Vector2 } from "scenerystack/dot";
import { ArrowNode } from "scenerystack/scenery-phet";
import { Checkbox, VerticalAquaRadioButtonGroup } from "scenerystack/sun";
import { button, createStatus, FONT, INK, languageLink, live, MAX_WIDTH, mount, MUTED, optInControls, para, setText, TINY } from "../kit/sim";
import { ANALYTICS_ENABLED, createRecorder } from "../kit/analytics";
import {
  AIR_SEALING, ALL_LEVELS, arrowFractions, breakdownLines, changeText, DATA_SOURCES_URL, FOUNDATIONS, houseViewLabel, debriefText, DEFAULT_DESIGN, DISCLAIMER, evaluate, GLOSSARY,
  barMax, barValues, disclaimerFor, introLines, MONEY_NOTE, MONEY_SOURCES_URL, moneyLines, MORE_TERMS, nextStepQuestion, pathsOf, ROOFS, startDesign, SYSTEMS, type FoundationId, type RoofId, type SystemId,
  fewestUpgradesToWin, levelById, NEXT_STEP_QUESTION, nextStepBest, nextStepSavings, nextStepText, outcomeText, parText, PREDICTION_QUESTION, type PathKey, predictionText, starsText, WALLS, WINDOWS,
  type AirId, type Design, type LevelId, type WallId, type WindowId,
} from "./model";
import { cueFor, playCue, soundOnByDefault } from "./sound";
import { T } from "./strings";

const SMALL = "14px system-ui, sans-serif";
const COLORS = { walls: "#b45309", windows: "#2563eb", air: "#15803d", roof: "#7c3aed", foundation: "#be185d", ink: INK, muted: MUTED };
const PATH_KEYS = ["walls", "windows", "air", "roof", "foundation"] as const;

const levelProperty = new Property<LevelId>("denver");
const wallProperty = new Property<WallId>(DEFAULT_DESIGN.wall);
const windowProperty = new Property<WindowId>(DEFAULT_DESIGN.window);
const airProperty = new Property<AirId>(DEFAULT_DESIGN.air);
const roofProperty = new Property<RoofId>(ROOFS[0].id);
const foundationProperty = new Property<FoundationId>(FOUNDATIONS[0].id);
const systemProperty = new Property<SystemId>(SYSTEMS[0].id);
const levelPaths = () => pathsOf(levelById(levelProperty.value));

let previous: Design | null = null; // design before the last single change (LH-11); null at level start
let resetting = false;
const guessProperty = new Property<number | null>(null); // prediction (LH-13)
const nextGuessProperty = new Property<PathKey | null>(null); // next-upgrade prediction (LH-15)
const currentDesign = (): Design => ({
  wall: wallProperty.value,
  window: windowProperty.value,
  air: airProperty.value,
  ...(levelPaths().includes("roof") ? { roof: roofProperty.value } : {}),
  ...(levelPaths().includes("foundation") ? { foundation: foundationProperty.value } : {}),
  ...(levelById(levelProperty.value).system ? { system: systemProperty.value } : {}),
});
const designProperties = [wallProperty, windowProperty, airProperty, roofProperty, foundationProperty, systemProperty] as Property<string>[];

// LH-2: every level starts with the existing house; the change line and prediction start over too.
levelProperty.lazyLink(() => {
  previous = null; // first: the resets below re-render, and the old design may lack this level's paths
  resetting = true;
  wallProperty.value = DEFAULT_DESIGN.wall;
  windowProperty.value = DEFAULT_DESIGN.window;
  airProperty.value = DEFAULT_DESIGN.air;
  roofProperty.value = ROOFS[0].id;
  foundationProperty.value = FOUNDATIONS[0].id;
  systemProperty.value = SYSTEMS[0].id;
  resetting = false;
  guessProperty.value = null;
});
for (const p of [levelProperty, ...designProperties] as Property<string>[]) p.lazyLink(() => (nextGuessProperty.value = null));
wallProperty.lazyLink((_v, old) => !resetting && (previous = { ...currentDesign(), wall: old }));
windowProperty.lazyLink((_v, old) => !resetting && (previous = { ...currentDesign(), window: old }));
airProperty.lazyLink((_v, old) => !resetting && (previous = { ...currentDesign(), air: old }));
roofProperty.lazyLink((_v, old) => !resetting && (previous = { ...currentDesign(), roof: old }));
foundationProperty.lazyLink((_v, old) => !resetting && (previous = { ...currentDesign(), foundation: old }));
systemProperty.lazyLink((_v, old) => !resetting && (previous = { ...currentDesign(), system: old }));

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
document.title = T.ui.title;
const rec = createRecorder("leaky-house"); // opt-in, local only (LH-20, docs/analytics.md)
const soundProperty = new Property(soundOnByDefault(matchMedia("(prefers-reduced-motion: reduce)").matches));
const outcomeNow = () => evaluate(currentDesign(), levelById(levelProperty.value)).outcome;
let cuedOutcome = outcomeNow();
let cuePending = false;
for (const p of [levelProperty, ...designProperties] as Property<string>[]) {
  p.lazyLink(() => {
    if (cuePending) return;
    cuePending = true;
    queueMicrotask(() => {
      cuePending = false;
      const now = outcomeNow();
      if (soundProperty.value) playCue(cueFor(cuedOutcome, now));
      const d = currentDesign();
      const res = evaluate(d, levelById(levelProperty.value));
      rec.record("choose", { level: levelProperty.value, wall: d.wall, window: d.window, air: d.air, roof: d.roof, foundation: d.foundation, system: d.system, outcome: res.outcome, energy: res.energy, load: res.loss.total, cost: res.cost });
      cuedOutcome = now;
    });
  });
}
const soundToggle = new Checkbox(soundProperty, new Text(T.ui.sound, { font: FONT, fill: COLORS.ink }), {
  accessibleName: T.ui.sound,
  positionInPDOM: true,
});

// Roof and foundation groups show only on levels with those paths (LH-21).
const pathGroups = {
  roof: group(T.ui.groups.roof, roofProperty, ROOFS),
  foundation: group(T.ui.groups.foundation, foundationProperty, FOUNDATIONS),
  system: group(T.ui.groups.system, systemProperty, SYSTEMS),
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
    group(T.ui.groups.level, levelProperty, ALL_LEVELS.map((l) => ({ id: l.id as LevelId, label: l.label ?? l.name }))),
    group(T.ui.groups.walls, wallProperty, WALLS),
    group(T.ui.groups.windows, windowProperty, WINDOWS),
    group(T.ui.groups.air, airProperty, AIR_SEALING),
    pathGroups.roof,
    pathGroups.foundation,
    pathGroups.system,
  ],
});

// Stacked heat-loss bar; the text lines below carry the same numbers (LH-3: not colour alone).
let BAR_W = MAX_WIDTH;
const BAR_H = 28;
const segments = PATH_KEYS.map((k) => new Rectangle(0, 0, 0, BAR_H, { fill: COLORS[k] }));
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
  roof: { x: 115, y: HOUSE_TOP + 34, dx: 0, dy: -1 }, // up from the attic (LH-21)
  foundation: { x: 90, y: HOUSE_TOP + 190, dx: -1, dy: 0 }, // out of the basement wall
} as const;
const basement = new Rectangle(90, HOUSE_TOP + 170, 140, 40, { fill: "#d6d3d1", stroke: COLORS.ink, visible: false });
const houseArrows = (Object.keys(ARROWS) as (keyof typeof ARROWS)[]).map((k) => {
  const a = ARROWS[k];
  return { k, a, node: new ArrowNode(a.x, a.y, a.x + a.dx, a.y + a.dy, { fill: COLORS[k], stroke: null, headHeight: 16, headWidth: 22, tailWidth: 9 }) };
});
const houseView = new Node({
  excludeInvisibleChildrenFromBounds: true, // the basement and its arrow take no space on levels without them
  tagName: "div",
  positionInPDOM: true,
  ariaRole: "img",
  children: [
    new Path(Shape.polygon([new Vector2(80, HOUSE_TOP + 60), new Vector2(160, HOUSE_TOP), new Vector2(240, HOUSE_TOP + 60)]), { fill: "#a8a29e" }),
    new Rectangle(90, HOUSE_TOP + 60, 140, 110, { fill: "#e7e5e4", stroke: COLORS.ink }),
    new Rectangle(175, HOUSE_TOP + 80, 40, 35, { fill: "#bfdbfe", stroke: COLORS.ink }),
    new Rectangle(115, HOUSE_TOP + 120, 30, 50, { fill: "#78716c" }),
    basement,
    ...houseArrows.map((h) => h.node),
  ],
});

const swatchKeys = [...PATH_KEYS, null] as const;
const breakdown = swatchKeys.map((k) => ({
  key: k,
  text: para(""),
  row: null as unknown as HBox,
  swatch: k ? new Rectangle(0, 0, 12, 12, { fill: COLORS[k] }) : new Rectangle(0, 0, 12, 12),
}));
breakdown.forEach((b) => (b.row = new HBox({ spacing: 8, children: [b.swatch, b.text] })));

// LH-13: predict before playing; never required.
const predictButtons = [1, 2, 3].map((n) => {
  const label = T.upgrades(n);
  return button(label, () => {
    guessProperty.value = n;
    rec.record("predict", { level: levelProperty.value, guess: n, right: n === fewestUpgradesToWin(levelById(levelProperty.value)) });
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
const NEXT_KEYS = (["walls", "windows", "air", "roof", "foundation"] as const).map((k) => [k, T.paths[k].title] as const);
const nextButtons = NEXT_KEYS.map(([key, label]) => {
    return button(label, () => {
      nextGuessProperty.value = key;
      rec.record("predict-next", { level: levelProperty.value, guess: key, right: key === nextStepBest(currentDesign(), levelById(levelProperty.value)) });
    });
  });
// Two rows so five buttons fit a 360 px screen; the second row only shows on levels with a roof or foundation (LH-9, LH-21).
const nextButtonRow = new VBox({
  align: "left",
  spacing: 8,
  children: [new HBox({ spacing: 8, children: nextButtons.slice(0, 3) }), new HBox({ spacing: 8, children: nextButtons.slice(3) })],
});
const nextStep = new VBox({ align: "left", spacing: 8, children: [nextQuestion, nextButtonRow, nextFeedback] });
const par = para("", `bold ${FONT}`);
const change = para("", `italic ${FONT}`);
const starsLine = para("", `bold ${FONT}`, "#166534");
const debrief = para("");
const moneyRows = [0, 1, 2, 3, 4].map(() => para("")); // LH-22: up to five lines
// LH-18: lines that change after a choice are announced without moving focus.
live(change, starsLine, debrief, predictFeedback, nextFeedback, nextQuestion, ...moneyRows);

const status = createStatus();
const intro = introLines(levelById("denver")).map((line) => para(line)); // per level: what to bring under the target
const disclaimer = para(DISCLAIMER, TINY, COLORS.muted); // per level: cooling levels state the cooling simplification

const content = new VBox({
      align: "left",
      spacing: 16,
      children: [
        para(T.ui.title, `bold 30px system-ui, sans-serif`, COLORS.ink, "h1"),
        languageLink(),
        new VBox({
          align: "left",
          children: [
            ...intro,
          ],
        }),
        soundToggle,
        ...(ANALYTICS_ENABLED ? [optInControls(rec, "leaky-house-record.json", () => requestLayout())] : []),
        para(T.ui.terms, `bold ${FONT}`, COLORS.ink, "h2"),
        new VBox({ tagName: "ul", align: "left", spacing: 4, children: [...GLOSSARY, ...MORE_TERMS].map((g) => para(g, SMALL, COLORS.ink, "li")) }),
        predict,
        nextStep,
        par,
        controls,
        bar,
        new VBox({ align: "left", spacing: 4, children: breakdown.map((b) => b.row) }),
        para(T.ui.barNote, SMALL, COLORS.muted),
        houseView,
        change,
        status.node,
        starsLine,
        debrief,
        para(T.ui.moneyTitle, `bold ${FONT}`, COLORS.ink, "h2"),
        new VBox({ align: "left", spacing: 4, children: moneyRows }),
        para(MONEY_NOTE, TINY, COLORS.muted),
        new RichText(`<a href="{{sources}}">${T.ui.moneySources}</a>`, {
          font: TINY,
          links: { sources: MONEY_SOURCES_URL },
          linkFill: "#1d4ed8",
          tagName: "p",
        }),
        disclaimer,
        new RichText(`<a href="{{sources}}">${T.ui.dataSources}</a>`, {
          font: TINY,
          links: { sources: DATA_SOURCES_URL },
          linkFill: "#1d4ed8",
          tagName: "p",
        }),
      ],
    });

function render() {
  const level = levelById(levelProperty.value);
  const d = currentDesign();
  const r = evaluate(d, level);
  const paths = pathsOf(level);
  pathGroups.roof.visible = paths.includes("roof");
  pathGroups.foundation.visible = paths.includes("foundation");
  pathGroups.system.visible = level.system === true;
  setText(disclaimer, disclaimerFor(level));
  NEXT_KEYS.forEach(([k], i) => (nextButtons[i]!.visible = paths.includes(k)));
  nextButtonRow.children[1]!.visible = paths.includes("roof") || paths.includes("foundation");
  const anyStep = Object.keys(nextStepSavings(d, level)).length > 0;
  setText(nextQuestion, anyStep ? nextStepQuestion(level) : nextStepText(d, level, null));
  introLines(level).forEach((line, i) => setText(intro[i]!, line));
  nextButtonRow.visible = anyStep;
  setText(nextFeedback, anyStep && nextGuessProperty.value ? nextStepText(d, level, nextGuessProperty.value) : "");
  setText(par, parText(level));
  setText(change, changeText(previous, d, level));
  setText(starsLine, starsText(r, level));
  setText(debrief, debriefText(d, level));
  const money = moneyLines(d, level);
  moneyRows.forEach((row, i) => setText(row, money[i] ?? ""));
  setText(predictFeedback, guessProperty.value === null ? "" : predictionText(level, guessProperty.value));
  const max = barMax(level); // fixed scale per level so the target line stays put
  const values = barValues(r, level);
  let x = 0;
  PATH_KEYS.forEach((k, i) => {
    const w = (BAR_W * (values[k] ?? 0)) / max;
    segments[i]!.setRect(x, 0, w, BAR_H);
    x += w;
  });
  targetLine.x = (BAR_W * level.target) / max;
  const f = arrowFractions(r.loss, level);
  for (const h of houseArrows) {
    h.node.visible = f[h.k] !== undefined;
    const len = ARROW_MAX * (f[h.k] ?? 0.01);
    h.node.setTailAndTip(h.a.x, h.a.y, h.a.x + h.a.dx * len, h.a.y + h.a.dy * len);
  }
  basement.visible = paths.includes("foundation");
  houseView.ariaLabel = houseViewLabel(r.loss, level);
  const rows = breakdown.filter((b) => b.key === null || paths.includes(b.key));
  for (const b of breakdown) b.row.visible = rows.includes(b);
  breakdownLines(r.loss).forEach((line, i) => {
    rows[i]!.text.string = line;
    rows[i]!.text.innerContent = line;
  });
  status.set(outcomeText(r, level), r.outcome === "win" ? "good" : "bad", BAR_W);
}
// Fit the layout to the window width (LH-9): the kit wraps text; the game sizes the bar and the groups.
const { requestLayout } = mount(content, (w) => {
  BAR_W = w;
  barTrack.setRect(0, 0, w, BAR_H);
  controls.preferredWidth = w;
  render();
});
for (const p of [levelProperty, ...designProperties, guessProperty, nextGuessProperty] as Property<unknown>[]) {
  p.lazyLink(() => {
    render();
    requestLayout();
  });
}
