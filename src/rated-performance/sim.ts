// SceneryStack build of Rated Performance. Every number and sentence comes from the shared model (RP-10).
import { Property } from "scenerystack/axon";
import { HBox, Text, VBox } from "scenerystack/scenery";
import { VerticalAquaRadioButtonGroup } from "scenerystack/sun";
import { button, createStatus, FONT, INK, languageLink, live, mount, MUTED, para, refocus, setText, TINY } from "../kit/sim";
import {
  bestText, DISCLAIMER, GROUPS, INTRO, modelLines, POINTS_TEXT, QUIZ, QUIZ_BUTTONS, quizFeedback, quizPrompt, quizScoreText, START,
  statusText, statusTone, unregulatedText, type Choice, type GroupKey, type QuizAnswer, type QuizId,
} from "./model";
import { T } from "./strings";

document.title = T.ui.title;
const H2 = "bold 20px system-ui, sans-serif";
let width = 0;

// Part 1: baseline rules (RP-1)
let quizIndex = 0;
const answers: Partial<Record<QuizId, QuizAnswer>> = {};
const quizPromptLine = para("", `bold ${FONT}`);
const quizFeedbackLine = para("");
const quizScoreLine = para("");
live(quizPromptLine, quizFeedbackLine, quizScoreLine);
const answerButtons = QUIZ_BUTTONS.map((b) => button(b.label, () => answer(b.answer)));
const quizButtons = new HBox({ spacing: 8, children: answerButtons });
const nextInputButton = button(T.ui.nextInput, () => {
  quizIndex++;
  renderQuiz();
  requestLayout();
  refocus([nextInputButton, ...answerButtons]);
});
const answered = () => QUIZ[quizIndex] !== undefined && answers[QUIZ[quizIndex]!.id] !== undefined;
function answer(guess: QuizAnswer) {
  const q = QUIZ[quizIndex];
  if (!q || answers[q.id]) return; // one answer per input: a double-click must not answer the next one
  answers[q.id] = guess;
  if (quizIndex === QUIZ.length - 1) quizIndex++;
  setText(quizFeedbackLine, quizFeedback(q.id, guess));
  setText(quizScoreLine, quizScoreText(answers));
  renderQuiz();
  requestLayout();
  // After the last input the quiz closes, so focus moves on to the design's first choice.
  const first = radioGroups[0];
  refocus([...answerButtons, nextInputButton, ...(first ? [first.getButton(properties[keys[0]!].value)] : [])]);
}
function renderQuiz() {
  setText(quizPromptLine, quizPrompt(quizIndex));
  quizButtons.visible = quizIndex < QUIZ.length;
  for (const b of answerButtons) b.enabled = !answered();
  nextInputButton.visible = answered();
}

// Part 2: proposed design (RP-2)
const keys = Object.keys(GROUPS) as GroupKey[];
const properties = Object.fromEntries(keys.map((k) => [k, new Property(START[k])])) as Record<GroupKey, Property<number>>;
const choice = (): Choice => Object.fromEntries(keys.map((k) => [k, properties[k].value])) as Choice;
const radioGroups: VerticalAquaRadioButtonGroup<number>[] = [];
const groupNode = (k: GroupKey) => {
  const g = GROUPS[k];
  const radios = new VerticalAquaRadioButtonGroup(
    properties[k],
    g.options.map((o, i) => ({
      value: i,
      createNode: () => new Text(o.label, { font: FONT, fill: INK }),
      options: { accessibleName: o.label, positionInPDOM: true }, // drawn where its accessible element sits
    })),
    { spacing: 6 },
  );
  radios.ariaLabel = g.name;
  radioGroups.push(radios);
  return new VBox({ align: "left", spacing: 6, children: [new Text(g.name, { font: `bold ${FONT}`, fill: INK }), radios] });
};
const status = createStatus();
const baselineLine = para("");
const proposedLine = para("");
const unregulatedLine = para("");
const bestLine = para("");
live(baselineLine, proposedLine, unregulatedLine, bestLine);

const content = new VBox({
  align: "left",
  spacing: 16,
  children: [
    para(T.ui.title, "bold 30px system-ui, sans-serif", undefined, "h1"),
    languageLink(),
    para(INTRO),
    para(T.ui.part1, H2, INK, "h2"),
    quizPromptLine,
    quizButtons,
    quizFeedbackLine,
    quizScoreLine,
    nextInputButton,
    para(T.ui.part2, H2, INK, "h2"),
    ...keys.map(groupNode),
    status.node,
    baselineLine,
    proposedLine,
    unregulatedLine,
    bestLine,
    para(POINTS_TEXT),
    para(DISCLAIMER, TINY, MUTED),
  ],
});

function render() {
  const c = choice();
  status.set(statusText(c), statusTone(c), width);
  const [b, p] = modelLines(c);
  setText(baselineLine, b);
  setText(proposedLine, p);
  setText(unregulatedLine, unregulatedText(c));
  setText(bestLine, bestText(c));
}
for (const k of keys) properties[k].lazyLink(() => {
  render();
  requestLayout();
});

const { requestLayout } = mount(content, (w) => {
  width = w;
  render();
});
renderQuiz();
render();
