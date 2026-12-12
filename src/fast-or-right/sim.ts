// SceneryStack build of Fast or Right?. Every number and sentence comes from the shared model (FR-9).
import { FlowBox, VBox } from "scenerystack/scenery";
import { button, createStatus, languageLink, live, mount, MUTED, optInControls, para, refocus, setText, TINY } from "../kit/sim";
import { ANALYTICS_ENABLED, createRecorder } from "../kit/analytics";
import {
  CHOICES, choose, points, debriefText, DISCLAIMER, finalText, INTRO, isFinished, next, questionText, resultText, resultTone,
  ROUNDS, scoreText, START, TRAINING_TEXT, type ChoiceId, type State,
} from "./model";
import { T } from "./strings";

document.title = T.ui.title;
let state: State = START;
const rec = createRecorder("fast-or-right"); // opt-in, local only (FR-10, docs/analytics.md)
function answer(c: ChoiceId) {
  if (state.answered) return;
  const r = ROUNDS[state.roundIndex]!;
  update(choose(state, c));
  refocus([...choiceButtons, nextButton, againButton]);
  rec.record("answer", { round: state.roundIndex + 1, r, choice: c, points: points(c, r), score: state.score });
}
let width = 0;

const question = para("", "bold 16px system-ui, sans-serif");
const score = para("");
const final = para("", "bold 16px system-ui, sans-serif");
const debrief = para("");
live(question, score, final, debrief);
const status = createStatus();

const choiceButtons = CHOICES.map((c) => button(c.label, () => answer(c.id)));
// Groups wrap onto new rows on narrow screens (FR-8).
const choices = new FlowBox({ orientation: "horizontal", wrap: true, spacing: 8, lineSpacing: 8, justify: "left", children: choiceButtons });
const nextButton = button(T.ui.next, () => {
  update(next(state));
  refocus([nextButton, ...choiceButtons]);
});
const againButton = button(T.ui.again, () => {
  rec.record("restart", { finalScore: state.score });
  update(START);
  refocus([againButton, ...choiceButtons]);
});

const content = new VBox({
  align: "left",
  spacing: 16,
  children: [
    para(T.ui.title, "bold 30px system-ui, sans-serif", undefined, "h1"),
    languageLink(),
    para(INTRO),
    para(TRAINING_TEXT),
    question,
    choices,
    status.node,
    score,
    final,
    debrief,
    nextButton,
    againButton,
    ...(ANALYTICS_ENABLED ? [optInControls(rec, "fast-or-right-record.json", () => requestLayout())] : []),
    para(DISCLAIMER, TINY, MUTED),
  ],
});

function render() {
  const r = ROUNDS[state.roundIndex]!;
  const answered = state.answered;
  setText(question, questionText(state.roundIndex));
  for (const b of choiceButtons) b.enabled = answered === null;
  if (answered) status.set(resultText(answered, r), resultTone(answered, r), width);
  else status.set(T.ui.choosePrompt, "neutral", width);
  setText(score, scoreText(state.score));
  setText(final, isFinished(state) ? finalText(state.score) : "");
  setText(debrief, isFinished(state) ? debriefText() : "");
  nextButton.visible = answered !== null && !isFinished(state);
  againButton.visible = isFinished(state);
}

const { requestLayout } = mount(content, (w) => {
  width = w;
  choices.preferredWidth = w;
  render();
});
function update(s: State) {
  state = s;
  render();
  requestLayout();
}
