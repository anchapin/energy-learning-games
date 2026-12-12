// SceneryStack build of Retrofit plan. Every number and sentence comes from the shared model (LH-23).
import { HBox, VBox, type Node } from "scenerystack/scenery";
import { button, createStatus, FONT, INK, languageLink, live, mount, MUTED, para, refocus, setText, TINY } from "../kit/sim";
import {
  ALL_STEPS, buy, canBuy, DISCLAIMER, finishYear, INTRO, isDone, isNext, PLAN, restartYear, resultLines, START_PLAN, statusText, yearLines, type PlanState,
} from "./model";
import { T } from "./strings";

document.title = T.ui.title;
let state: PlanState = START_PLAN;
let width = 0;

const status = createStatus();
const stepButtons = ALL_STEPS.map((step, i) => button(step.label, () => press(stepButtons[i]!, () => buy(state, step.id))));
const upgrades = new VBox({
  align: "left",
  spacing: 8,
  excludeInvisibleChildrenFromBounds: true,
  children: [para(T.ui.upgrades, `bold ${FONT}`, INK, "h2"), ...stepButtons],
});
const restartButton = button(T.ui.restart, () => press(restartButton, () => restartYear(state)));
// One button per year (and "Plan again"), so each has a fixed accessible name; only the current one shows.
const finishButtons = Array.from({ length: PLAN.years }, (_, i) => button(T.ui.finish(i + 1), () => press(finishButtons[i]!, () => finishYear(state))));
const againButton = button(T.ui.again, () => press(againButton, () => START_PLAN));
const yearButtons = [...finishButtons, againButton];
const yearRows = Array.from({ length: PLAN.years }, () => para(""));
const result = para("");
const lesson = para("");
live(...yearRows, result, lesson);

const content = new VBox({
  align: "left",
  spacing: 16,
  children: [
    para(T.ui.title, "bold 30px system-ui, sans-serif", undefined, "h1"),
    languageLink(),
    para(INTRO),
    status.node,
    upgrades,
    new HBox({ spacing: 8, excludeInvisibleChildrenFromBounds: true, children: [restartButton, ...finishButtons, againButton] }),
    new VBox({ align: "left", spacing: 4, children: yearRows }),
    result,
    lesson,
    para(DISCLAIMER, TINY, MUTED),
  ],
});

function render() {
  const done = isDone(state);
  status.set(statusText(state), done ? "good" : "neutral", width);
  ALL_STEPS.forEach((step, i) => {
    stepButtons[i]!.visible = isNext(state, step.id);
    stepButtons[i]!.enabled = canBuy(state, step.id);
  });
  upgrades.visible = !done;
  restartButton.visible = !done;
  finishButtons.forEach((b, i) => (b.visible = !done && state.year === i + 1));
  againButton.visible = done;
  const lines = yearLines(state);
  yearRows.forEach((row, i) => setText(row, lines[i] ?? ""));
  const [r = "", l = ""] = resultLines(state);
  setText(result, r);
  setText(lesson, l);
}

const { requestLayout } = mount(content, (w) => {
  width = w;
  render();
});
function update(s: PlanState) {
  state = s;
  render();
  requestLayout();
}
/** A press can hide the pressed button; focus moves as in the prototype: the next affordable step, else the shown year button. */
function press(pressed: Node, next: () => PlanState) {
  update(next());
  const i = stepButtons.indexOf(pressed as (typeof stepButtons)[number]);
  refocus(i >= 0 ? [pressed, ...stepButtons.slice(i + 1), ...stepButtons.slice(0, i), ...yearButtons] : [pressed, ...yearButtons]);
}
