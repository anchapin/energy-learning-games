// SceneryStack build of Peak Shaver. Every number and sentence comes from the shared model (specs/peak-shaver.md).
import { Property } from "scenerystack/axon";
import { FlowBox, Text, VBox } from "scenerystack/scenery";
import { VerticalAquaRadioButtonGroup } from "scenerystack/sun";
import { createStatus, FONT, INK, languageLink, live, mount, MUTED, para, setText, TINY } from "../kit/sim";
import { BATTERIES, BATTERY_OPTIONS, DISCLAIMER, hourlyText, INTRO, isBest, lessonText, PROCESS_OPTIONS, PROCESSES, RATE_OPTIONS, RATES, START, START_OPTIONS, STARTS, statusText, type Plan } from "./model";
import { T } from "./strings";

document.title = T.ui.title;
let width = 0;
const start = new Property<number>(START.start);
const rate = new Property<number>(START.rate);
const process_ = new Property<number>(START.process);
const battery = new Property<Plan["battery"]>(START.battery);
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
    group(T.groups.start, start, START_OPTIONS, STARTS),
    group(T.groups.rate, rate, RATE_OPTIONS, RATES),
    group(T.groups.process, process_, PROCESS_OPTIONS, PROCESSES),
    group(T.groups.battery, battery, BATTERY_OPTIONS, BATTERIES),
  ],
});
const status = createStatus();
const hourly = para("");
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
    hourly,
    lesson,
    para(DISCLAIMER, TINY, MUTED),
  ],
});

function render() {
  const p: Plan = { start: start.value, rate: rate.value, process: process_.value, battery: battery.value };
  status.set(statusText(p), isBest(p) ? "good" : "neutral", width);
  setText(hourly, hourlyText(p));
  setText(lesson, lessonText(p));
}
for (const p of [start, rate, process_, battery] as Property<unknown>[]) p.lazyLink(() => {
  render();
  requestLayout();
});
const { requestLayout } = mount(content, (w) => {
  width = w;
  groups.preferredWidth = w;
  render();
});
