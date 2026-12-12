// Plain-DOM prototype of Fault Finder. Every number and sentence comes from the shared model (specs/fault-finder.md).
import { $, languageLink, setStatus } from "../kit/dom";
import { ANSWER_OPTIONS, CASES, caseTitle, choose, DISCLAIMER, feedbackText, INTRO, lessonText, score, START, statusText, trendLines } from "./model";
import { T } from "./strings";

let answers = START;

document.title = T.ui.prototypeTitle;
languageLink($("language"));
$("title").textContent = T.ui.title;
$("intro").textContent = INTRO;
$("note").textContent = DISCLAIMER;

const feedback = CASES.map((c, i) => {
  const section = document.createElement("section");
  const title = Object.assign(document.createElement("h2"), { textContent: caseTitle(i) });
  const trend = Object.assign(document.createElement("ul"), { className: "trend" });
  trend.append(...trendLines(c).map((line) => Object.assign(document.createElement("li"), { textContent: line })));
  const box = document.createElement("div");
  box.setAttribute("role", "radiogroup");
  box.setAttribute("aria-label", `${caseTitle(i)}: ${T.diagnosis}`);
  box.append(Object.assign(document.createElement("span"), { className: "group-name", textContent: T.diagnosis }));
  ANSWER_OPTIONS.forEach((text, k) => {
    const input = Object.assign(document.createElement("input"), { type: "radio", name: `case-${i}`, checked: k === 0 });
    input.addEventListener("change", () => {
      answers = choose(answers, i, k);
      render();
    });
    const label = document.createElement("label");
    label.append(input, ` ${text}`);
    box.append(label);
  });
  const line = document.createElement("p");
  line.setAttribute("aria-live", "polite");
  section.append(title, trend, box, line);
  $("cases").append(section);
  return line;
});

function render() {
  setStatus($("status"), statusText(answers), score(answers) === 4 ? "good" : "neutral");
  CASES.forEach((c, i) => (feedback[i]!.textContent = feedbackText(c, answers.now[i]!)));
  $("lesson").textContent = lessonText(answers);
}
render();
