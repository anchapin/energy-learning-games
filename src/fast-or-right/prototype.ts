// Plain-DOM prototype of Fast or Right?. Every number and sentence comes from the shared model (FR-9).
import { $, buttonRow, languageLink, optInControls, refocus, setStatus } from "../kit/dom";
import { ANALYTICS_ENABLED, createRecorder } from "../kit/analytics";
import {
  CHOICES, choose, points, debriefText, DISCLAIMER, finalText, INTRO, isFinished, next, questionText, resultText, resultTone, ROUNDS,
  scoreText, START, TRAINING_TEXT, type ChoiceId, type State,
} from "./model";
import { T } from "./strings";

let state: State = START;
const rec = createRecorder("fast-or-right"); // opt-in, local only (FR-10, docs/analytics.md)
if (ANALYTICS_ENABLED) optInControls($("record"), rec, "fast-or-right-record.json");

function answer(c: ChoiceId) {
  if (state.answered) return;
  const r = ROUNDS[state.roundIndex]!;
  update(choose(state, c));
  refocus([nextButton!]);
  rec.record("answer", { round: state.roundIndex + 1, r, choice: c, points: points(c, r), score: state.score });
}
function again() {
  rec.record("restart", { finalScore: state.score });
  update(START);
  refocus(choiceButtons);
}

document.title = T.ui.prototypeTitle;
languageLink($("language"));
$("title").textContent = T.ui.title;
$("intro").textContent = INTRO;
$("training").textContent = TRAINING_TEXT;
$("note").textContent = DISCLAIMER;
const choiceButtons = buttonRow($("choices"), CHOICES.map((c) => ({ label: c.label, onPress: () => answer(c.id) })));
const [nextButton] = buttonRow($("next"), [{ label: "", onPress: () => (isFinished(state) ? again() : (update(next(state)), refocus(choiceButtons))) }]);

function update(s: State) {
  state = s;
  const answered = state.answered;
  $("question").textContent = questionText(state.roundIndex);
  for (const b of choiceButtons) b.disabled = answered !== null;
  const r = ROUNDS[state.roundIndex]!;
  if (answered) setStatus($("status"), resultText(answered, r), resultTone(answered, r));
  else setStatus($("status"), T.ui.choosePrompt, "neutral");
  $("score").textContent = scoreText(state.score);
  $("final").textContent = isFinished(state) ? finalText(state.score) : "";
  $("debrief").textContent = isFinished(state) ? debriefText() : "";
  $("next").hidden = answered === null;
  nextButton!.textContent = isFinished(state) ? T.ui.again : T.ui.next;
}
update(START);
