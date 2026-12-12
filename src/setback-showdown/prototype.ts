// Plain-DOM prototype of Setback Showdown. Every number and sentence comes from the shared model (specs/setback-showdown.md).
import { $, languageLink, setStatus } from "../kit/dom";
import { DISCLAIMER, EQUIP_OPTIONS, EQUIPS, INTRO, isBest, lessonText, RECOVERIES, RECOVERY_OPTIONS, SETBACK_OPTIONS, SETBACKS, START, statusText, STYLE_OPTIONS, STYLES, type Plan } from "./model";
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
group("equip", EQUIP_OPTIONS, EQUIPS);
group("setback", SETBACK_OPTIONS, SETBACKS);
group("recovery", RECOVERY_OPTIONS, RECOVERIES);
group("style", STYLE_OPTIONS, STYLES);

function render() {
  setStatus($("status"), statusText(plan), isBest(plan) ? "good" : "neutral");
  $("lesson").textContent = lessonText(plan);
}
render();
