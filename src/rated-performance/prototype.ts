// Plain-DOM prototype of Rated Performance. Every number and sentence comes from the shared model (RP-10).
import { $, buttonRow, languageLink, refocus, setStatus } from "../kit/dom";
import {
  bestText, DISCLAIMER, GROUPS, INTRO, modelLines, POINTS_TEXT, QUIZ, QUIZ_BUTTONS, quizFeedback, quizPrompt, quizScoreText, START,
  statusText, statusTone, unregulatedText, type Choice, type GroupKey, type QuizAnswer, type QuizId,
} from "./model";
import { T } from "./strings";

let choice: Choice = START;
let quizIndex = 0;
const answers: Partial<Record<QuizId, QuizAnswer>> = {};

document.title = T.ui.prototypeTitle;
languageLink($("language"));
$("title").textContent = T.ui.title;
$("part1").textContent = T.ui.part1;
$("part2").textContent = T.ui.part2;
$("intro").textContent = INTRO;
$("points-rule").textContent = POINTS_TEXT;
$("note").textContent = DISCLAIMER;

const answerButtons = buttonRow($("quiz-buttons"), QUIZ_BUTTONS.map((b) => ({ label: b.label, onPress: () => answer(b.answer) })));
const [nextInputButton] = buttonRow($("quiz-next"), [{ label: T.ui.nextInput, onPress: () => (quizIndex++, renderQuiz(), refocus(answerButtons)) }]);
const answered = () => QUIZ[quizIndex] !== undefined && answers[QUIZ[quizIndex]!.id] !== undefined;
function answer(guess: QuizAnswer) {
  const q = QUIZ[quizIndex];
  if (!q || answers[q.id]) return; // one answer per input: a double-click must not answer the next one
  answers[q.id] = guess;
  if (quizIndex === QUIZ.length - 1) quizIndex++;
  $("quiz-feedback").textContent = quizFeedback(q.id, guess);
  $("quiz-score").textContent = quizScoreText(answers);
  renderQuiz();
  // After the last input the quiz closes, so focus moves on to the design's first choice.
  refocus([nextInputButton!, $("groups").querySelector<HTMLElement>("input:checked")]);
}
function renderQuiz() {
  $("quiz-prompt").textContent = quizPrompt(quizIndex);
  $("quiz-buttons").hidden = quizIndex >= QUIZ.length;
  for (const b of answerButtons) b.disabled = answered();
  $("quiz-next").hidden = !answered();
}

for (const key of Object.keys(GROUPS) as GroupKey[]) {
  const g = GROUPS[key];
  const box = document.createElement("div");
  box.setAttribute("role", "radiogroup");
  const title = Object.assign(document.createElement("span"), { className: "group-name", id: `g-${key}`, textContent: g.name });
  box.setAttribute("aria-labelledby", title.id);
  box.append(title);
  g.options.forEach((o, i) => {
    const input = Object.assign(document.createElement("input"), { type: "radio", name: key, checked: START[key] === i });
    input.addEventListener("change", () => {
      choice = { ...choice, [key]: i };
      render();
    });
    const label = document.createElement("label");
    label.append(input, ` ${o.label}`);
    box.append(label);
  });
  $("groups").append(box);
}

function render() {
  setStatus($("status"), statusText(choice), statusTone(choice));
  const [b, p] = modelLines(choice);
  $("baseline").textContent = b;
  $("proposed").textContent = p;
  $("unregulated").textContent = unregulatedText(choice);
  $("best").textContent = bestText(choice);
}
renderQuiz();
render();
