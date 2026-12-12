// Opt-in learning record (#18), shared by every game. Off by default; kept in memory on this device only; the
// player can download it as JSON. Nothing is sent anywhere. What is recorded: docs/analytics.md.

export const OPT_IN_LABEL = "Record my choices on this device (nothing is sent anywhere)";
export const DOWNLOAD_LABEL = "Download my record";
/** Bounded so a very long session can't exhaust memory; later events are not recorded. */
export const MAX_EVENTS = 5000;

/** False in the one-file offline export, which ships without the record (#15). */
export const ANALYTICS_ENABLED: boolean = import.meta.env.VITE_ANALYTICS !== "off";

export type Detail = Readonly<Record<string, string | number | boolean | null>>;
export type RecordedEvent = { readonly n: number; readonly t: number; readonly event: string; readonly detail: Detail };

const primitive = (v: unknown) => v === null || ["string", "number", "boolean"].includes(typeof v);

export function createRecorder(game: string, now: () => number = () => performance.now()) {
  let on = false;
  let start = 0;
  let events: RecordedEvent[] = [];
  return {
    get on() {
      return on;
    },
    /** Turning on starts a fresh record; turning off deletes it. */
    setOn(value: boolean) {
      on = value;
      events = [];
      start = now();
    },
    record(event: string, detail: Record<string, unknown>) {
      if (!on || events.length >= MAX_EVENTS) return;
      const kept = Object.fromEntries(Object.entries(detail).filter(([, v]) => primitive(v))) as Detail;
      events.push(Object.freeze({ n: events.length + 1, t: Math.round((now() - start) / 100) / 10, event, detail: Object.freeze(kept) }));
    },
    get events(): readonly RecordedEvent[] {
      return events.slice();
    },
    toJSON(): string {
      return JSON.stringify({ schema: 1, game, events }, null, 2);
    },
  };
}
export type Recorder = ReturnType<typeof createRecorder>;

/** Saves text as a file on the player's device. */
export function downloadText(filename: string, text: string): void {
  const url = URL.createObjectURL(new Blob([text], { type: "application/json" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: filename });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}
