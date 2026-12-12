// Plain-DOM prototype of Portfolio Standard. Every number and sentence comes from the shared model (specs/portfolio-standard.md).
import { $, buttonRow, languageLink, refocus, setStatus } from "../kit/dom";
import {
  ALL_STEPS, buildingLines, buy, canBuy, DISCLAIMER, finishPeriod, INTRO, isDone, isNext, periodLines, restartPeriod, resultLines, START, statusText, type PortfolioState,
} from "./model";
import { T } from "./strings";

let state: PortfolioState = START;

document.title = T.ui.prototypeTitle;
languageLink($("language"));
$("title").textContent = T.ui.title;
$("intro").textContent = INTRO;
$("buildings-title").textContent = T.ui.buildingsHeading;
$("retrofits-title").textContent = T.ui.retrofits;
$("note").textContent = DISCLAIMER;

const stepButtons = buttonRow(
  $("steps"),
  ALL_STEPS.map((step, i) => ({
    label: step.label,
    onPress: () => (update(buy(state, step.building)), refocus([...stepButtons.slice(i + 1), ...stepButtons.slice(0, i), finishButton!])),
  })),
);
const [restartButton, finishButton] = buttonRow($("period-buttons"), [
  { label: T.ui.restart, onPress: () => update(restartPeriod(state)) },
  { label: "", onPress: () => update(isDone(state) ? START : finishPeriod(state)) },
]);

function update(s: PortfolioState) {
  state = s;
  setStatus($("status"), statusText(s), isDone(s) ? "good" : "neutral");
  $("buildings").replaceChildren(...buildingLines(s).map((line) => Object.assign(document.createElement("li"), { textContent: line })));
  ALL_STEPS.forEach((step, i) => {
    stepButtons[i]!.hidden = !isNext(s, step.building, step.to);
    stepButtons[i]!.disabled = !canBuy(s, step.building);
  });
  $("steps").parentElement!.hidden = isDone(s);
  restartButton!.hidden = isDone(s);
  finishButton!.textContent = isDone(s) ? T.ui.again : T.ui.finish(s.period);
  // Add only the new period's line (screen readers then read just that line); clear the list when the plan restarts.
  const lines = periodLines(s);
  const list = $("periods");
  if (list.children.length > lines.length) list.replaceChildren();
  for (const line of lines.slice(list.children.length)) list.append(Object.assign(document.createElement("li"), { textContent: line }));
  const [result = "", lesson = ""] = resultLines(s);
  $("result").textContent = result;
  $("lesson").textContent = lesson;
}
update(START);
