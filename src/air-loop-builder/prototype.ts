// Plain-DOM prototype of Air Loop Builder. Every number and sentence comes from the shared model (specs/air-loop-builder.md).
import { $, languageLink, setStatus } from "../kit/dom";
import { DISCLAIMER, FAN_OPTIONS, FANS, INTRO, isBest, lessonText, OA_OPTIONS, OAS, SAT_OPTIONS, SATS, START, statusText, TERMINAL_OPTIONS, TERMINALS, worstText, type Plan } from "./model";
import { T } from "./strings";

let plan: Plan = START;

document.title = T.ui.prototypeTitle;
languageLink($("language"));
$("title").textContent = T.ui.title;
$("intro").textContent = INTRO;
$("note").textContent = DISCLAIMER;

const group = <K extends keyof Plan>(key: K, labels: readonly string[], values: readonly Plan[K][]) => {
  const box = document.createElement("div");
  box.setAttribute("role", "radiogroup");
  const title = Object.assign(document.createElement("span"), { className: "group-name", id: `g-${key}`, textContent: T.groups[key] });
  box.setAttribute("aria-labelledby", title.id);
  box.append(title);
  labels.forEach((text, i) => {
    const input = Object.assign(document.createElement("input"), { type: "radio", name: key, checked: plan[key] === values[i] });
    input.addEventListener("change", () => {
      plan = { ...plan, [key]: values[i] };
      render();
    });
    const label = document.createElement("label");
    label.append(input, ` ${text}`);
    box.append(label);
  });
  $("groups").append(box);
};
group("fan", FAN_OPTIONS, FANS);
group("terminals", TERMINAL_OPTIONS, TERMINALS);
group("sat", SAT_OPTIONS, SATS);
group("oa", OA_OPTIONS, OAS);

function render() {
  setStatus($("status"), statusText(plan), isBest(plan) ? "good" : "neutral");
  $("worst").textContent = worstText(plan);
  $("lesson").textContent = lessonText(plan);
}
render();
