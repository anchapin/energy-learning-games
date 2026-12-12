// Plain-DOM prototype of Leaky House. All numbers and text come from the shared model (LH-8).
import {
  AIR_SEALING, ALL_LEVELS, arrowFractions, barMax, barValues, disclaimerFor, introLines, MONEY_NOTE, MONEY_SOURCES_URL, moneyLines, MORE_TERMS, nextStepQuestion, SYSTEMS, breakdownLines, changeText, DATA_SOURCES_URL, FOUNDATIONS, houseViewLabel, debriefText, DISCLAIMER, evaluate, GLOSSARY, levelById, pathsOf, ROOFS, startDesign,
  fewestUpgradesToWin, NEXT_STEP_QUESTION, nextStepBest, nextStepSavings, nextStepText, outcomeText, parText, PREDICTION_QUESTION, type PathKey, predictionText, starsText, WALLS, WINDOWS, type Design, type LevelId,
} from "./model";
import { $, buttonRow, languageLink, optInControls, setStatus } from "../kit/dom";
import { ANALYTICS_ENABLED, createRecorder } from "../kit/analytics";
import { cueFor, playCue, soundOnByDefault } from "./sound";
import { T } from "./strings";

// House view (LH-17): same geometry as the SceneryStack build.
const ARROW_MAX = 85;
const HOUSE_TOP = 95;
const ARROWS = {
  walls: { x: 90, y: HOUSE_TOP + 95, dx: -1, dy: 0 },
  windows: { x: 215, y: HOUSE_TOP + 97.5, dx: 1, dy: 0 },
  air: { x: 160, y: HOUSE_TOP, dx: 0, dy: -1 },
  roof: { x: 115, y: HOUSE_TOP + 34, dx: 0, dy: -1 }, // up from the attic (LH-21)
  foundation: { x: 90, y: HOUSE_TOP + 190, dx: -1, dy: 0 }, // out of the basement wall
} as const;
/** Arrow polygon from tail along (dx, dy): shaft 9 wide, head 22 wide and 16 long. */
function arrowPoints(x: number, y: number, dx: number, dy: number, len: number): string {
  const head = Math.min(16, len);
  const [px, py] = [-dy, dx]; // perpendicular
  const at = (along: number, across: number) => `${x + dx * along + px * across},${y + dy * along + py * across}`;
  return [at(0, -4.5), at(len - head, -4.5), at(len - head, -11), at(len, 0), at(len - head, 11), at(len - head, 4.5), at(0, 4.5)].join(" ");
}

const soundBox = document.getElementById("sound") as HTMLInputElement;
const rec = createRecorder("leaky-house"); // opt-in, local only (LH-20, docs/analytics.md)
if (ANALYTICS_ENABLED) optInControls($("record"), rec, "leaky-house-record.json");
soundBox.checked = soundOnByDefault(matchMedia("(prefers-reduced-motion: reduce)").matches);

let levelId: LevelId = "denver";
let design: Design = startDesign(levelById(levelId));
let previous: Design | null = null; // design before the last single change (LH-11); null at level start
let guess: number | null = null; // prediction (LH-13); cleared on level switch
let nextGuess: PathKey | null = null; // next-upgrade prediction (LH-15); cleared on any change


type Group = { name: string; key: "level" | keyof Design; path?: PathKey | "system"; options: readonly { id: string; label: string }[] };
const GROUPS: Group[] = [
  { name: T.ui.groups.level, key: "level", options: ALL_LEVELS.map((l) => ({ id: l.id, label: l.label ?? l.name })) },
  { name: T.ui.groups.walls, key: "wall", path: "walls", options: WALLS },
  { name: T.ui.groups.windows, key: "window", path: "windows", options: WINDOWS },
  { name: T.ui.groups.air, key: "air", path: "air", options: AIR_SEALING },
  { name: T.ui.groups.roof, key: "roof", path: "roof", options: ROOFS },
  { name: T.ui.groups.foundation, key: "foundation", path: "foundation", options: FOUNDATIONS },
  { name: T.ui.groups.system, key: "system", path: "system", options: SYSTEMS },
];
const pathGroups = new Map<PathKey | "system", HTMLElement>(); // shown only on levels with that path or choice (LH-21)

for (const g of GROUPS) {
  const box = document.createElement("div");
  if (g.path) pathGroups.set(g.path, box);
  box.setAttribute("role", "radiogroup");
  const title = Object.assign(document.createElement("span"), { className: "group-name", id: `g-${g.key}`, textContent: g.name });
  box.setAttribute("aria-labelledby", title.id);
  box.append(title);
  for (const o of g.options) {
    const input = Object.assign(document.createElement("input"), { type: "radio", name: g.key, value: o.id });
    input.addEventListener("change", () => {
      const before = evaluate(design, levelById(levelId)).outcome;
      if (g.key === "level") {
        levelId = o.id as LevelId;
        design = startDesign(levelById(levelId)); // LH-2: every level starts with the existing house
        previous = null;
        guess = null;
        nextGuess = null;
      } else {
        previous = design;
        design = { ...design, [g.key]: o.id };
        nextGuess = null;
      }
      const res = evaluate(design, levelById(levelId));
      const after = res.outcome;
      rec.record("choose", { level: levelId, wall: design.wall, window: design.window, air: design.air, roof: design.roof, foundation: design.foundation, system: design.system, outcome: after, energy: res.energy, load: res.loss.total, cost: res.cost });
      if (soundBox.checked) playCue(cueFor(before, after));
      render();
    });
    const label = document.createElement("label");
    label.append(input, ` ${o.label}`);
    box.append(label);
  }
  $("groups").append(box);
}
document.title = T.ui.prototypeTitle;
languageLink($("language"));
$("title").textContent = T.ui.title;
$("sound-label").textContent = T.ui.sound;
$("terms-title").textContent = T.ui.terms;
$("bar-note").textContent = T.ui.barNote;
$("money-title").textContent = T.ui.moneyTitle;
$("money-sources").textContent = T.ui.moneySources;
$("sources").textContent = T.ui.dataSources;
($("sources") as HTMLAnchorElement).href = DATA_SOURCES_URL;
$("predict-q").textContent = PREDICTION_QUESTION;
buttonRow(
  $("predict-buttons"),
  [1, 2, 3].map((n) => ({ label: T.upgrades(n), onPress: () => {
    guess = n;
    rec.record("predict", { level: levelId, guess: n, right: n === fewestUpgradesToWin(levelById(levelId)) });
    render();
  } })),
);
const NEXT_KEYS = (["walls", "windows", "air", "roof", "foundation"] as const).map((k) => [k, T.paths[k].title] as const);
const nextButtons = buttonRow(
  $("next-buttons"),
  NEXT_KEYS.map(([key, label]) => ({
    label,
    onPress: () => {
      nextGuess = key;
      rec.record("predict-next", { level: levelId, guess: key, right: key === nextStepBest(design, levelById(levelId)) });
      render();
    },
  })),
);
$("money-note").textContent = MONEY_NOTE;
($("money-sources") as HTMLAnchorElement).href = MONEY_SOURCES_URL;
$("terms").replaceChildren(...[...GLOSSARY, ...MORE_TERMS].map((line) => Object.assign(document.createElement("li"), { textContent: line })));

function render() {
  const level = levelById(levelId);
  const r = evaluate(design, level);
  const checked: Record<string, string> = { level: levelId, ...design };
  document.querySelectorAll<HTMLInputElement>("input[type=radio]").forEach((i) => (i.checked = checked[i.name] === i.value));

  const paths = pathsOf(level);
  for (const [k, box] of pathGroups) box.hidden = k === "system" ? !level.system : !paths.includes(k);
  NEXT_KEYS.forEach(([k], i) => (nextButtons[i]!.hidden = !paths.includes(k)));
  // Bar scale fits the worst case of the current level so the target line stays put.
  const max = barMax(level);
  const pct = (v: number) => `${(100 * v) / max}%`;
  const bar = barValues(r, level);
  $("bars").replaceChildren(
    ...paths.map((k) => Object.assign(document.createElement("span"), { className: k, style: `width:${pct(bar[k]!)}` })),
    Object.assign(document.createElement("i"), { className: "target", style: `left:${pct(level.target)}` }),
  );
  const swatches = [...paths, ""];
  $("breakdown").replaceChildren(
    ...breakdownLines(r.loss).map((line, i) => {
      const li = document.createElement("li");
      if (swatches[i]) li.append(Object.assign(document.createElement("i"), { className: `swatch ${swatches[i]}`, ariaHidden: "true" }));
      li.append(Object.assign(document.createElement("span"), { textContent: line }));
      return li;
    }),
  );
  const anyStep = Object.keys(nextStepSavings(design, level)).length > 0;
  $("next-q").textContent = anyStep ? nextStepQuestion(level) : nextStepText(design, level, null);
  $("intro").textContent = introLines(level).join(" ");
  $("next-buttons").hidden = !anyStep;
  $("next-feedback").textContent = anyStep && nextGuess ? nextStepText(design, level, nextGuess) : "";
  $("par").textContent = parText(level);
  $("change").textContent = changeText(previous, design, level);
  $("stars").textContent = starsText(r, level);
  $("debrief").textContent = debriefText(design, level);
  $("money").replaceChildren(...moneyLines(design, level).map((line) => Object.assign(document.createElement("li"), { textContent: line })));
  $("predict-feedback").textContent = guess === null ? "" : predictionText(level, guess);
  const f = arrowFractions(r.loss, level);
  for (const [k, a] of Object.entries(ARROWS) as [PathKey, (typeof ARROWS)[PathKey]][]) {
    $(`arrow-${k}`).setAttribute("points", f[k] === undefined ? "" : arrowPoints(a.x, a.y, a.dx, a.dy, ARROW_MAX * f[k]));
  }
  const basement = paths.includes("foundation");
  $("basement").setAttribute("display", basement ? "inline" : "none"); // SVG ignores the hidden attribute
  $("house").setAttribute("viewBox", `0 0 320 ${basement ? 315 : 275}`);
  $("house").setAttribute("height", basement ? "315" : "275");
  $("house").setAttribute("aria-label", houseViewLabel(r.loss, level));
  $("note").textContent = disclaimerFor(level);
  setStatus($("status"), outcomeText(r, level), r.outcome === "win" ? "good" : "bad");
}
render();
