// SceneryStack build of Balance Point. Every number and sentence comes from the shared model (specs/balance-point.md).
import { Property } from "scenerystack/axon";
import { FlowBox, Text, VBox } from "scenerystack/scenery";
import { VerticalAquaRadioButtonGroup } from "scenerystack/sun";
import { createStatus, FONT, INK, languageLink, live, mount, MUTED, para, setText, TINY } from "../kit/sim";
import { BACKUP_OPTIONS, BACKUPS, DISCLAIMER, INTRO, isBest, lessonText, SIZE_OPTIONS, SIZES, START, statusText, TABLE_TEMPS, tableLines } from "./model";
import { T } from "./strings";

document.title = T.ui.title;
let width = 0;
const size = new Property<number>(START.size);
const kw = new Property<number>(START.kw);
const group = (name: string, property: Property<number>, labels: readonly string[], values: readonly number[]) => {
  const radios = new VerticalAquaRadioButtonGroup(
    property,
    labels.map((text, i) => ({
      value: values[i]!,
      createNode: () => new Text(text, { font: FONT, fill: INK }),
      options: { accessibleName: text, positionInPDOM: true }, // drawn where its accessible element sits
    })),
    { spacing: 6 },
  );
  radios.ariaLabel = name;
  return new VBox({ align: "left", spacing: 6, children: [new Text(name, { font: `bold ${FONT}`, fill: INK }), radios] });
};
const groups = new FlowBox({
  orientation: "horizontal",
  wrap: true,
  spacing: 24,
  lineSpacing: 16,
  align: "top",
  children: [group(T.sizeGroup, size, SIZE_OPTIONS, SIZES), group(T.backupGroup, kw, BACKUP_OPTIONS, BACKUPS)],
});
const status = createStatus();
const rows = TABLE_TEMPS.map(() => para(""));
const lesson = para("");
live(lesson);

const content = new VBox({
  align: "left",
  spacing: 16,
  children: [
    para(T.ui.title, "bold 30px system-ui, sans-serif", undefined, "h1"),
    languageLink(),
    para(INTRO),
    groups,
    status.node,
    para(T.tableHeading, `bold ${FONT}`, INK, "h2"),
    new VBox({ align: "left", spacing: 4, children: rows }),
    lesson,
    para(DISCLAIMER, TINY, MUTED),
  ],
});

function render() {
  const d = { size: size.value, kw: kw.value };
  status.set(statusText(d), isBest(d) ? "good" : "neutral", width);
  const lines = tableLines(d);
  rows.forEach((row, i) => setText(row, lines[i]!));
  setText(lesson, lessonText(d));
}
for (const p of [size, kw]) p.lazyLink(() => {
  render();
  requestLayout();
});
const { requestLayout } = mount(content, (w) => {
  width = w;
  groups.preferredWidth = w;
  render();
});
