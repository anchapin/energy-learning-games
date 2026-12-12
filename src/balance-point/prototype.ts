// Plain-DOM prototype of Balance Point. Every number and sentence comes from the shared model (specs/balance-point.md).
import { $, languageLink, setStatus } from "../kit/dom";
import { BACKUP_OPTIONS, BACKUPS, DISCLAIMER, INTRO, isBest, lessonText, SIZE_OPTIONS, SIZES, START, statusText, tableLines, type Design } from "./model";
import { T } from "./strings";

let design: Design = START;

document.title = T.ui.prototypeTitle;
languageLink($("language"));
$("title").textContent = T.ui.title;
$("intro").textContent = INTRO;
$("table-title").textContent = T.tableHeading;
$("note").textContent = DISCLAIMER;

const group = (key: "size" | "kw", name: string, labels: readonly string[], values: readonly number[]) => {
  const box = document.createElement("div");
  box.setAttribute("role", "radiogroup");
  const title = Object.assign(document.createElement("span"), { className: "group-name", id: `g-${key}`, textContent: name });
  box.setAttribute("aria-labelledby", title.id);
  box.append(title);
  labels.forEach((text, i) => {
    const input = Object.assign(document.createElement("input"), { type: "radio", name: key, checked: design[key] === values[i] });
    input.addEventListener("change", () => {
      design = { ...design, [key]: values[i]! };
      render();
    });
    const label = document.createElement("label");
    label.append(input, ` ${text}`);
    box.append(label);
  });
  $("groups").append(box);
};
group("size", T.sizeGroup, SIZE_OPTIONS, SIZES);
group("kw", T.backupGroup, BACKUP_OPTIONS, BACKUPS);

function render() {
  setStatus($("status"), statusText(design), isBest(design) ? "good" : "neutral");
  $("table").replaceChildren(...tableLines(design).map((line) => Object.assign(document.createElement("li"), { textContent: line })));
  $("lesson").textContent = lessonText(design);
}
render();
