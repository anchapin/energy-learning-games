import { describe, expect, it } from "vitest";
import { createRecorder, MAX_EVENTS } from "./analytics";
import { RECORD_T } from "./strings";

const clock = () => {
  let t = 1000;
  return { now: () => t, advance: (ms: number) => (t += ms) };
};

describe("opt-in recorder (#18)", () => {
  it("is off by default and records nothing until the player opts in", () => {
    const c = clock();
    const rec = createRecorder("leaky-house", c.now);
    expect(rec.on).toBe(false);
    rec.record("choose", { wall: "r13" });
    expect(rec.events).toEqual([]);
  });

  it("records events in order with seconds since opting in", () => {
    const c = clock();
    const rec = createRecorder("fast-or-right", c.now);
    rec.setOn(true);
    c.advance(1500);
    rec.record("answer", { round: 1, choice: "full" });
    c.advance(2340);
    rec.record("answer", { round: 2, choice: "confident" });
    expect(rec.events).toEqual([
      { n: 1, t: 1.5, event: "answer", detail: { round: 1, choice: "full" } },
      { n: 2, t: 3.8, event: "answer", detail: { round: 2, choice: "confident" } },
    ]);
    expect(JSON.parse(rec.toJSON())).toEqual({ schema: 1, game: "fast-or-right", events: rec.events });
  });

  it("opting out deletes the record and stops recording", () => {
    const rec = createRecorder("leaky-house", clock().now);
    rec.setOn(true);
    rec.record("choose", { wall: "r13" });
    rec.setOn(false);
    expect(rec.events).toEqual([]);
    rec.record("choose", { wall: "r21" });
    expect(rec.events).toEqual([]);
  });

  it("keeps only primitive details, so nothing about the device or person can ride along", () => {
    const rec = createRecorder("leaky-house", clock().now);
    rec.setOn(true);
    rec.record("choose", { wall: "r13", nested: { a: 1 } as unknown as string, fn: (() => 1) as unknown as string });
    expect(rec.events[0]!.detail).toEqual({ wall: "r13" });
    expect(Object.keys(JSON.parse(rec.toJSON()))).toEqual(["schema", "game", "events"]);
  });

  it("keeps at most MAX_EVENTS events", () => {
    const rec = createRecorder("leaky-house", clock().now);
    rec.setOn(true);
    for (let i = 0; i < MAX_EVENTS + 10; i++) rec.record("choose", { i });
    expect(rec.events).toHaveLength(MAX_EVENTS);
    expect(rec.events.at(-1)!.detail).toEqual({ i: MAX_EVENTS - 1 });
  });

  it("labels say nothing is sent", () => {
    expect(RECORD_T.optIn).toBe("Record my choices on this device (nothing is sent anywhere)");
    expect(RECORD_T.download).toBe("Download my record");
  });
});
