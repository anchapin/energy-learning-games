// SceneryStack build of Fault Finder. Every number and sentence comes from the shared model (specs/fault-finder.md).
import { Property } from "scenerystack/axon";
import { Text, VBox } from "scenerystack/scenery";
import { VerticalAquaRadioButtonGroup } from "scenerystack/sun";
import { createStatus, FONT, INK, languageLink, live, mount, MUTED, para, setText, TINY } from "../kit/sim";
import { ANSWER_OPTIONS, CASES, caseTitle, choose, DISCLAIMER, feedbackText, INTRO, lessonText, score, START, statusText, trendLines } from "./model";
import { T } from "./strings";

document.title = T.ui.title;
let width = 0;
const answers = CASES.map((_, i) => new Property<number>(START.now[i]!));
let state = START;
const feedback = CASES.map(() => para(""));
live(...feedback);
const caseNode = (i: number) => {
  const radios = new VerticalAquaRadioButtonGroup(
    answers[i]!,
    ANSWER_OPTIONS.map((text, k) => ({
      value: k,
      createNode: () => new Text(text, { font: FONT, fill: INK }),
      options: { accessibleName: text, positionInPDOM: true }, // drawn where its accessible element sits
    })),
    { spacing: 6 },
  );
  radios.ariaLabel = `${caseTitle(i)}: ${T.diagnosis}`;
  return new VBox({
    align: "left",
    spacing: 8,
    children: [
      para(caseTitle(i), `bold 22px system-ui, sans-serif`, INK, "h2"),
      new VBox({ align: "left", spacing: 4, children: trendLines(CASES[i]!).map((line) => para(line)) }),
      new Text(T.diagnosis, { font: `bold ${FONT}`, fill: INK }),
      radios,
      feedback[i]!,
    ],
  });
};
const status = createStatus();
const lesson = para("");
live(lesson);

const content = new VBox({
  align: "left",
  spacing: 16,
  children: [
    para(T.ui.title, "bold 30px system-ui, sans-serif", undefined, "h1"),
    languageLink(),
    para(INTRO),
    status.node,
    ...CASES.map((_, i) => caseNode(i)),
    lesson,
    para(DISCLAIMER, TINY, MUTED),
  ],
});

function render() {
  status.set(statusText(state), score(state) === 4 ? "good" : "neutral", width);
  CASES.forEach((c, i) => setText(feedback[i]!, feedbackText(c, state.now[i]!)));
  setText(lesson, lessonText(state));
}
answers.forEach((p, i) => p.lazyLink((k) => {
  state = choose(state, i, k);
  render();
  requestLayout();
}));
const { requestLayout } = mount(content, (w) => {
  width = w;
  render();
});
