import { describe, expect, it } from "vitest";
import { CUES, cueFor, soundOnByDefault } from "./sound";

describe("sound (LH-19)", () => {
  it("starts off when the system asks for reduced motion", () => {
    expect(soundOnByDefault(true)).toBe(false);
    expect(soundOnByDefault(false)).toBe(true);
  });

  it("plays the win cue only when the design becomes a win", () => {
    expect(cueFor("too-leaky", "win")).toBe("win");
    expect(cueFor("win", "win")).toBe("change");
    expect(cueFor("win", "over-budget")).toBe("change");
    expect(cueFor("too-leaky", "too-leaky")).toBe("change");
  });

  it("the win cue rises over three notes; the change cue is one note", () => {
    expect(CUES.win).toHaveLength(3);
    expect([...CUES.win].sort((a, b) => a - b)).toEqual([...CUES.win]);
    expect(CUES.change).toHaveLength(1);
  });
});
