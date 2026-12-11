// Plain-DOM prototype of Leaky House. All numbers and text come from the shared model (LH-8).
import {
  AIR_SEALING, breakdownLines, changeText, DATA_SOURCES_URL, debriefText, DEFAULT_DESIGN, DISCLAIMER, evaluate, GLOSSARY, LEVELS, levelById,
  NEXT_STEP_QUESTION, nextStepSavings, nextStepText, outcomeText, parText, PREDICTION_QUESTION, type PathKey, predictionText, starsText, WALLS, WINDOWS, type Design, type LevelId,
} from "./model";

let levelId: LevelId = "denver";
let design: Design = { ...DEFAULT_DESIGN };
let previous: Design | null = null; // design before the last single change (LH-11); null at level start
let guess: number | null = null; // prediction (LH-13); cleared on level switch
let nextGuess: PathKey | null = null; // next-upgrade prediction (LH-15); cleared on any change

const $ = (id: string) => document.getElementById(id)!;

type Group = { name: string; key: "level" | keyof Design; options: readonly { id: string; label: string }[] };
const GROUPS: Group[] = [
  { name: "Level", key: "level", options: LEVELS.map((l) => ({ id: l.id, label: l.name })) },
  { name: "Walls", key: "wall", options: WALLS },
  { name: "Windows", key: "window", options: WINDOWS },
  { name: "Air sealing", key: "air", options: AIR_SEALING },
];

for (const g of GROUPS) {
  const box = document.createElement("div");
  box.setAttribute("role", "radiogroup");
  const title = Object.assign(document.createElement("span"), { className: "group-name", id: `g-${g.key}`, textContent: g.name });
  box.setAttribute("aria-labelledby", title.id);
  box.append(title);
  for (const o of g.options) {
    const input = Object.assign(document.createElement("input"), { type: "radio", name: g.key, value: o.id });
    input.addEventListener("change", () => {
      if (g.key === "level") {
        levelId = o.id as LevelId;
        design = { ...DEFAULT_DESIGN }; // LH-2: every level starts with the existing house
        previous = null;
        guess = null;
        nextGuess = null;
      } else {
        previous = design;
        design = { ...design, [g.key]: o.id };
        nextGuess = null;
      }
      render();
    });
    const label = document.createElement("label");
    label.append(input, ` ${o.label}`);
    box.append(label);
  }
  $("groups").append(box);
}
$("note").textContent = DISCLAIMER;
($("sources") as HTMLAnchorElement).href = DATA_SOURCES_URL;
$("predict-q").textContent = PREDICTION_QUESTION;
for (const n of [1, 2, 3]) {
  const b = Object.assign(document.createElement("button"), { type: "button", textContent: `${n} upgrade${n === 1 ? "" : "s"}` });
  b.addEventListener("click", () => {
    guess = n;
    render();
  });
  $("predict-buttons").append(b);
}
$("next-q").textContent = NEXT_STEP_QUESTION;
for (const [key, label] of [["walls", "Walls"], ["windows", "Windows"], ["air", "Air leaks"]] as const) {
  const b = Object.assign(document.createElement("button"), { type: "button", textContent: label, id: `next-${key}` });
  b.addEventListener("click", () => {
    nextGuess = key;
    render();
  });
  $("next-buttons").append(b);
}
$("terms").replaceChildren(...GLOSSARY.map((line) => Object.assign(document.createElement("li"), { textContent: line })));

function render() {
  const level = levelById(levelId);
  const r = evaluate(design, level);
  const checked: Record<string, string> = { level: levelId, ...design };
  document.querySelectorAll<HTMLInputElement>("input[type=radio]").forEach((i) => (i.checked = checked[i.name] === i.value));

  // Bar scale fits the worst case of the current level so the target line stays put.
  const max = evaluate(DEFAULT_DESIGN, level).loss.total;
  const pct = (v: number) => `${(100 * v) / max}%`;
  $("bars").replaceChildren(
    ...(["walls", "windows", "air"] as const).map((k) => Object.assign(document.createElement("span"), { className: k, style: `width:${pct(r.loss[k])}` })),
    Object.assign(document.createElement("i"), { className: "target", style: `left:${pct(level.target)}` }),
  );
  const swatches = ["walls", "windows", "air", ""];
  $("breakdown").replaceChildren(
    ...breakdownLines(r.loss).map((line, i) => {
      const li = document.createElement("li");
      if (swatches[i]) li.append(Object.assign(document.createElement("i"), { className: `swatch ${swatches[i]}`, ariaHidden: "true" }));
      li.append(Object.assign(document.createElement("span"), { textContent: line }));
      return li;
    }),
  );
  const anyStep = Object.keys(nextStepSavings(design, level)).length > 0;
  $("next-q").textContent = anyStep ? NEXT_STEP_QUESTION : nextStepText(design, level, null);
  $("next-buttons").hidden = !anyStep;
  $("next-feedback").textContent = anyStep && nextGuess ? nextStepText(design, level, nextGuess) : "";
  $("par").textContent = parText(level);
  $("change").textContent = changeText(previous, design, level);
  $("stars").textContent = starsText(r, level);
  $("debrief").textContent = debriefText(design, level);
  $("predict-feedback").textContent = guess === null ? "" : predictionText(level, guess);
  $("status").textContent = outcomeText(r, level);
  $("status").dataset.outcome = r.outcome;
}
render();
