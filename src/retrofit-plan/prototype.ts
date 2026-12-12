// Plain-DOM prototype of Retrofit plan. Every number and sentence comes from the shared model (LH-23).
import { $, buttonRow, languageLink, setStatus } from "../kit/dom";
import {
  ALL_STEPS, buy, canBuy, DISCLAIMER, finishYear, INTRO, isDone, isNext, restartYear, resultLines, START_PLAN, statusText, yearLines, type PlanState,
} from "./model";
import { T } from "./strings";

let state: PlanState = START_PLAN;

document.title = T.ui.prototypeTitle;
languageLink($("language"));
$("title").textContent = T.ui.title;
$("intro").textContent = INTRO;
$("upgrades-title").textContent = T.ui.upgrades;
$("note").textContent = DISCLAIMER;

const stepButtons = buttonRow($("steps"), ALL_STEPS.map((step) => ({ label: step.label, onPress: () => update(buy(state, step.id)) })));
const [restartButton, finishButton] = buttonRow($("year-buttons"), [
  { label: T.ui.restart, onPress: () => update(restartYear(state)) },
  { label: "", onPress: () => update(isDone(state) ? START_PLAN : finishYear(state)) },
]);

function update(s: PlanState) {
  state = s;
  setStatus($("status"), statusText(s), isDone(s) ? "good" : "neutral");
  ALL_STEPS.forEach((step, i) => {
    stepButtons[i]!.hidden = !isNext(s, step.id);
    stepButtons[i]!.disabled = !canBuy(s, step.id);
  });
  $("steps").parentElement!.hidden = isDone(s);
  restartButton!.hidden = isDone(s);
  finishButton!.textContent = isDone(s) ? T.ui.again : T.ui.finish(s.year);
  $("years").replaceChildren(...yearLines(s).map((line) => Object.assign(document.createElement("li"), { textContent: line })));
  const [result = "", lesson = ""] = resultLines(s);
  $("result").textContent = result;
  $("lesson").textContent = lesson;
}
update(START_PLAN);
