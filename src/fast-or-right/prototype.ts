// Plain-DOM prototype of Fast or Right?. Every number and sentence comes from the shared model (FR-9).
import { $, buttonRow, setStatus } from "../kit/dom";
import {
  CHOICES, choose, debriefText, DISCLAIMER, finalText, INTRO, isFinished, next, questionText, resultText, resultTone, ROUNDS,
  scoreText, START, TRAINING_TEXT, type State,
} from "./model";

let state: State = START;

$("intro").textContent = INTRO;
$("training").textContent = TRAINING_TEXT;
$("note").textContent = DISCLAIMER;
const choiceButtons = buttonRow($("choices"), CHOICES.map((c) => ({ label: c.label, onPress: () => update(choose(state, c.id)) })));
const [nextButton] = buttonRow($("next"), [{ label: "", onPress: () => update(isFinished(state) ? START : next(state)) }]);

function update(s: State) {
  state = s;
  const answered = state.answered;
  $("question").textContent = questionText(state.roundIndex);
  for (const b of choiceButtons) b.disabled = answered !== null;
  const r = ROUNDS[state.roundIndex]!;
  if (answered) setStatus($("status"), resultText(answered, r), resultTone(answered, r));
  else setStatus($("status"), "Choose how to answer this question.", "neutral");
  $("score").textContent = scoreText(state.score);
  $("final").textContent = isFinished(state) ? finalText(state.score) : "";
  $("debrief").textContent = isFinished(state) ? debriefText() : "";
  $("next").hidden = answered === null;
  nextButton!.textContent = isFinished(state) ? "Play again" : "Next question";
}
update(START);
