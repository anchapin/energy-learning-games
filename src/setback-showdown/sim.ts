// SceneryStack build of Setback Showdown. Every number and sentence comes from the shared model (specs/setback-showdown.md).
import { Property } from "scenerystack/axon";
import { FlowBox, Text, VBox } from "scenerystack/scenery";
import { VerticalAquaRadioButtonGroup } from "scenerystack/sun";
import { createStatus, FONT, INK, languageLink, live, mount, MUTED, para, setText, TINY } from "../kit/sim";
import { DISCLAIMER, EQUIP_OPTIONS, EQUIPS, INTRO, isBest, lessonText, RECOVERIES, RECOVERY_OPTIONS, SETBACK_OPTIONS, SETBACKS, START, statusText, STYLE_OPTIONS, STYLES, type Plan } from "./model";
import { T } from "./strings";

document.title = T.ui.title;
let width = 0;
const equip = new Property<Plan["equip"]>(START.equip);
const setback = new Property<number>(START.setback);
const recovery = new Property<number>(START.recovery);
const style = new Property<Plan["style"]>(START.style);
const group = <V>(name: string, property: Property<V>, labels: readonly string[], values: readonly V[]) => {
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
  children: [
    group(T.groups.equip, equip, EQUIP_OPTIONS, EQUIPS),
    group(T.groups.setback, setback, SETBACK_OPTIONS, SETBACKS),
    group(T.groups.recovery, recovery, RECOVERY_OPTIONS, RECOVERIES),
    group(T.groups.style, style, STYLE_OPTIONS, STYLES),
  ],
});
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
    groups,
    status.node,
    lesson,
    para(DISCLAIMER, TINY, MUTED),
  ],
});

function render() {
  const p: Plan = { equip: equip.value, setback: setback.value, recovery: recovery.value, style: style.value };
  status.set(statusText(p), isBest(p) ? "good" : "neutral", width);
  setText(lesson, lessonText(p));
}
for (const p of [equip, setback, recovery, style] as Property<unknown>[]) p.lazyLink(() => {
  render();
  requestLayout();
});
const { requestLayout } = mount(content, (w) => {
  width = w;
  groups.preferredWidth = w;
  render();
});
