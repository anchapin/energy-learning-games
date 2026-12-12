// Plain-DOM prototype of Peak Shaver. Every number and sentence comes from the shared model (specs/peak-shaver.md).
import { $, languageLink, setStatus } from "../kit/dom";
import { BATTERIES, BATTERY_OPTIONS, DISCLAIMER, hourlyText, INTRO, isBest, lessonText, PROCESS_OPTIONS, PROCESSES, RATE_OPTIONS, RATES, START, START_OPTIONS, STARTS, statusText, type Plan } from "./model";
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
group("start", START_OPTIONS, STARTS);
group("rate", RATE_OPTIONS, RATES);
group("process", PROCESS_OPTIONS, PROCESSES);
group("battery", BATTERY_OPTIONS, BATTERIES);

function render() {
  setStatus($("status"), statusText(plan), isBest(plan) ? "good" : "neutral");
  $("hourly").textContent = hourlyText(plan);
  $("lesson").textContent = lessonText(plan);
}
render();
