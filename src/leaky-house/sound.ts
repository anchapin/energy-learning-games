// Audio cues (LH-19): a few WebAudio tones, no asset files. Every cue repeats what the outcome text already says.
import type { Outcome } from "./model";

export const CUES = Object.freeze({ change: Object.freeze([440]), win: Object.freeze([523.25, 659.25, 783.99]) });
export type Cue = keyof typeof CUES;

export const soundOnByDefault = (prefersReducedMotion: boolean): boolean => !prefersReducedMotion;
export const cueFor = (before: Outcome, after: Outcome): Cue => (after === "win" && before !== "win" ? "win" : "change");

let ctx: AudioContext | undefined;
/** Plays a cue; any audio failure (no WebAudio, blocked context) is ignored so play and rendering continue. */
export function playCue(cue: Cue): void {
  try {
    scheduleCue(cue);
  } catch {
    // Cues only repeat the outcome text, so losing one loses no information.
  }
}

function scheduleCue(cue: Cue): void {
  ctx ??= new AudioContext();
  const start = ctx.currentTime;
  CUES[cue].forEach((freq, i) => {
    const osc = ctx!.createOscillator();
    const gain = ctx!.createGain();
    const t = start + i * 0.12;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.08, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.15);
    osc.connect(gain).connect(ctx!.destination);
    osc.start(t);
    osc.stop(t + 0.16);
  });
}
