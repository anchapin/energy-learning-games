// SceneryStack build of Air Loop Builder. Every number and sentence comes from the shared model (specs/air-loop-builder.md).
import { Property } from "scenerystack/axon";
import { FlowBox, Text, VBox } from "scenerystack/scenery";
import { VerticalAquaRadioButtonGroup } from "scenerystack/sun";
import { createStatus, FONT, INK, languageLink, live, mount, MUTED, para, setText, TINY } from "../kit/sim";
import { DISCLAIMER, FAN_OPTIONS, FANS, INTRO, isBest, lessonText, OA_OPTIONS, OAS, SAT_OPTIONS, SATS, START, statusText, TERMINAL_OPTIONS, TERMINALS, worstText, type Plan } from "./model";
import { T } from "./strings";

document.title = T.ui.title;
let width = 0;
const fan = new Property<Plan["fan"]>(START.fan);
const terminals = new Property<Plan["terminals"]>(START.terminals);
const sat = new Property<Plan["sat"]>(START.sat);
const oa = new Property<Plan["oa"]>(START.oa);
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
    group(T.groups.fan, fan, FAN_OPTIONS, FANS),
    group(T.groups.terminals, terminals, TERMINAL_OPTIONS, TERMINALS),
    group(T.groups.sat, sat, SAT_OPTIONS, SATS),
    group(T.groups.oa, oa, OA_OPTIONS, OAS),
  ],
});
const status = createStatus();
const worst = para("");
const lesson = para("");
live(worst, lesson);

const content = new VBox({
  align: "left",
  spacing: 16,
  children: [
    para(T.ui.title, "bold 30px system-ui, sans-serif", undefined, "h1"),
    languageLink(),
    para(INTRO),
    groups,
    status.node,
    worst,
    lesson,
    para(DISCLAIMER, TINY, MUTED),
  ],
});

function render() {
  const p: Plan = { fan: fan.value, terminals: terminals.value, sat: sat.value, oa: oa.value };
  status.set(statusText(p), isBest(p) ? "good" : "neutral", width);
  setText(worst, worstText(p));
  setText(lesson, lessonText(p));
}
for (const p of [fan, terminals, sat, oa] as Property<unknown>[]) p.lazyLink(() => {
  render();
  requestLayout();
});
const { requestLayout } = mount(content, (w) => {
  width = w;
  groups.preferredWidth = w;
  render();
});
