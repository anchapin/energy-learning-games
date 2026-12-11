// SceneryStack build of Leaky House. All numbers and text come from the shared model (LH-8).
import { Property } from "scenerystack/axon";
import { Display, HBox, Node, Rectangle, Text, VBox } from "scenerystack/scenery";
import { VerticalAquaRadioButtonGroup } from "scenerystack/sun";
import {
  AIR_SEALING, breakdownLines, DEFAULT_DESIGN, DISCLAIMER, evaluate, LEVELS, levelById, outcomeText,
  WALLS, WINDOWS, type AirId, type Design, type LevelId, type WallId, type WindowId,
} from "./model";

const FONT = "16px system-ui, sans-serif";
const COLORS = { walls: "#b45309", windows: "#2563eb", air: "#15803d", ink: "#1c1917", muted: "#57534e" };
const WIDTH = 760;

// Visible text that is also in the accessibility tree as the given tag.
const para = (text: string, font = FONT, fill = COLORS.ink, tagName = "p") =>
  new Text(text, { font, fill, maxWidth: WIDTH, tagName, innerContent: text });

const levelProperty = new Property<LevelId>("denver");
const wallProperty = new Property<WallId>(DEFAULT_DESIGN.wall);
const windowProperty = new Property<WindowId>(DEFAULT_DESIGN.window);
const airProperty = new Property<AirId>(DEFAULT_DESIGN.air);

// LH-2: every level starts with the existing house.
levelProperty.lazyLink(() => {
  wallProperty.value = DEFAULT_DESIGN.wall;
  windowProperty.value = DEFAULT_DESIGN.window;
  airProperty.value = DEFAULT_DESIGN.air;
});

const optionTexts = new Map<string, Node>(); // label -> drawn label, for the pointer test hook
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

const controls = new HBox({
  spacing: 28,
  align: "top",
  children: [
    group("Level", levelProperty, LEVELS.map((l) => ({ id: l.id, label: l.name }))),
    group("Walls", wallProperty, WALLS),
    group("Windows", windowProperty, WINDOWS),
    group("Air sealing", airProperty, AIR_SEALING),
  ],
});

// Stacked heat-loss bar; the text lines below carry the same numbers (LH-3: not colour alone).
const BAR_W = WIDTH, BAR_H = 28;
const segments = (["walls", "windows", "air"] as const).map((k) => new Rectangle(0, 0, 0, BAR_H, { fill: COLORS[k] }));
const targetLine = new Rectangle(0, -6, 3, BAR_H + 12, { fill: COLORS.ink });
const bar = new Node({ children: [new Rectangle(0, 0, BAR_W, BAR_H, { fill: "#f5f5f4" }), ...segments, targetLine] });

const swatchKeys = ["walls", "windows", "air", null] as const;
const breakdown = swatchKeys.map((k) => ({
  text: para(""),
  row: null as unknown as HBox,
  swatch: k ? new Rectangle(0, 0, 12, 12, { fill: COLORS[k] }) : new Rectangle(0, 0, 12, 12),
}));
breakdown.forEach((b) => (b.row = new HBox({ spacing: 8, children: [b.swatch, b.text] })));

const statusBox = new Rectangle(0, 0, WIDTH, 44, { cornerRadius: 6 });
const status = new Text("", { font: `bold ${FONT}`, tagName: "p", ariaRole: "status", maxWidth: WIDTH - 32 });
const statusNode = new Node({ children: [statusBox, status] });

const root = new Node({
  renderer: "canvas", // no duplicate SVG text in the DOM; the accessible copy lives in the PDOM
  children: [
    new VBox({
      align: "left",
      spacing: 16,
      x: 24,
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
        controls,
        bar,
        new VBox({ align: "left", spacing: 4, children: breakdown.map((b) => b.row) }),
        para("The black line on the bar is the target.", "14px system-ui, sans-serif", COLORS.muted),
        statusNode,
        para(DISCLAIMER, "13px system-ui, sans-serif", COLORS.muted),
      ],
    }),
  ],
});

function render() {
  const level = levelById(levelProperty.value);
  const d: Design = { wall: wallProperty.value, window: windowProperty.value, air: airProperty.value };
  const r = evaluate(d, level);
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
  status.left = 16;
  status.centerY = statusBox.centerY;
}
for (const p of [levelProperty, wallProperty, windowProperty, airProperty] as Property<string>[]) p.lazyLink(render);
render();

const display = new Display(root, { width: WIDTH + 48, height: 720, backgroundColor: "#ffffff", accessibility: true });
document.body.appendChild(display.domElement);
display.initializeEvents();
display.updateDisplay();
display.updateOnRequestAnimationFrame(() => {});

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
