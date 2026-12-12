// SceneryStack build of Portfolio Standard. Every number and sentence comes from the shared model (specs/portfolio-standard.md).
import { HBox, VBox, type Node } from "scenerystack/scenery";
import { button, createStatus, FONT, INK, languageLink, live, mount, MUTED, para, refocus, setText, TINY } from "../kit/sim";
import {
  ALL_STEPS, BUILDINGS, buildingLines, buy, canBuy, DISCLAIMER, finishPeriod, INTRO, isDone, isNext, periodLines, restartPeriod, resultLines, RULES, START, statusText,
  type PortfolioState,
} from "./model";
import { T } from "./strings";

document.title = T.ui.title;
let state: PortfolioState = START;
let width = 0;
const PERIODS = RULES.periods.length;

const status = createStatus();
const buildingRows = BUILDINGS.map(() => para(""));
const stepButtons = ALL_STEPS.map((step, i) => button(step.label, () => press(stepButtons[i]!, () => buy(state, step.building))));
const retrofits = new VBox({
  align: "left",
  spacing: 8,
  excludeInvisibleChildrenFromBounds: true,
  children: [para(T.ui.retrofits, `bold ${FONT}`, INK, "h2"), ...stepButtons],
});
const restartButton = button(T.ui.restart, () => press(restartButton, () => restartPeriod(state)));
// One button per period (and "Plan again"), so each has a fixed accessible name; only the current one shows.
const finishButtons = Array.from({ length: PERIODS }, (_, i) => button(T.ui.finish(i + 1), () => press(finishButtons[i]!, () => finishPeriod(state))));
const againButton = button(T.ui.again, () => press(againButton, () => START));
const periodButtons = [...finishButtons, againButton];
const periodRows = Array.from({ length: PERIODS }, () => para(""));
const result = para("");
const lesson = para("");
live(...periodRows, result, lesson);

const content = new VBox({
  align: "left",
  spacing: 16,
  children: [
    para(T.ui.title, "bold 30px system-ui, sans-serif", undefined, "h1"),
    languageLink(),
    para(INTRO),
    status.node,
    para(T.ui.buildingsHeading, `bold ${FONT}`, INK, "h2"),
    new VBox({ align: "left", spacing: 4, children: buildingRows }),
    retrofits,
    new HBox({ spacing: 8, excludeInvisibleChildrenFromBounds: true, children: [restartButton, ...periodButtons] }),
    new VBox({ align: "left", spacing: 4, children: periodRows }),
    result,
    lesson,
    para(DISCLAIMER, TINY, MUTED),
  ],
});

function render() {
  const done = isDone(state);
  status.set(statusText(state), done ? "good" : "neutral", width);
  const lines = buildingLines(state);
  buildingRows.forEach((row, i) => setText(row, lines[i]!));
  ALL_STEPS.forEach((step, i) => {
    stepButtons[i]!.visible = isNext(state, step.building, step.to);
    stepButtons[i]!.enabled = canBuy(state, step.building);
  });
  retrofits.visible = !done;
  restartButton.visible = !done;
  finishButtons.forEach((b, i) => (b.visible = !done && state.period === i + 1));
  againButton.visible = done;
  const periods = periodLines(state);
  periodRows.forEach((row, i) => setText(row, periods[i] ?? ""));
  const [r = "", l = ""] = resultLines(state);
  setText(result, r);
  setText(lesson, l);
}

const { requestLayout } = mount(content, (w) => {
  width = w;
  render();
});
function update(s: PortfolioState) {
  state = s;
  render();
  requestLayout();
}
/** A press can hide the pressed button; focus moves as in the prototype: the next affordable step, else the shown period button. */
function press(pressed: Node, next: () => PortfolioState) {
  update(next());
  const i = stepButtons.indexOf(pressed as (typeof stepButtons)[number]);
  refocus(i >= 0 ? [pressed, ...stepButtons.slice(i + 1), ...stepButtons.slice(0, i), ...periodButtons] : [pressed, ...periodButtons]);
}
