import { invoke } from "@tauri-apps/api/core";
import { AudioIO, speech, type Preferences } from "./audio";
const next = {
  INITIALIZING: ["LISTENING", "WAKE_WORD_LISTENING", "SPEAKING"],
  IDLE: ["INITIALIZING", "UNDERSTANDING", "GENERATING_RESPONSE"],
  WAKE_WORD_LISTENING: ["TRANSCRIBING"],
  LISTENING: ["TRANSCRIBING"],
  TRANSCRIBING: ["UNDERSTANDING", "WAITING_FOR_CONFIRMATION", "INITIALIZING"],
  UNDERSTANDING: ["EXECUTING_TOOL"],
  EXECUTING_TOOL: ["GENERATING_RESPONSE"],
  GENERATING_RESPONSE: ["SPEAKING", "WAITING_FOR_CONFIRMATION"],
  SPEAKING: ["GENERATING_RESPONSE", "WAITING_FOR_CONFIRMATION", "INITIALIZING"],
  WAITING_FOR_CONFIRMATION: ["UNDERSTANDING", "INITIALIZING"],
  COMPLETED: [
    "INITIALIZING",
    "UNDERSTANDING",
    "GENERATING_RESPONSE",
    "WAITING_FOR_CONFIRMATION",
  ],
  ERROR: [],
  UNAVAILABLE: [],
};
export type Phase = keyof typeof next;
export function canMove(a: Phase, b: Phase) {
  return (
    a === b ||
    ["IDLE", "ERROR", "UNAVAILABLE", "COMPLETED"].includes(b) ||
    (next[a] as string[]).includes(b)
  );
}
export function voiceCommand(text: string) {
  const q = text
    .toLowerCase()
    .replace(/[.,!?]/g, "")
    .replace(/^(?:hey |okay )?core\s+/, "")
    .trim();
  if (
    /^(stop( listening| speaking)?|end conversation|cancel( that)?|let me ask something else)$/.test(
      q,
    )
  )
    return "stop";
  if (/^(mute( yourself)?|unmute( yourself)?)$/.test(q))
    return q.startsWith("un") ? "unmute" : "mute";
  if (/^(repeat( that)?|say that again)$/.test(q)) return "repeat";
}
export function spoken(text: string) {
  return text
    .replace(/\b(PETG|PLA|ABS|TPU|ASA|STL)\b/gi, (s) =>
      s.toUpperCase().split("").join(" "),
    )
    .replace(/(\d)\s*kg\b/gi, "$1 kilograms")
    .replace(/(\d)\s*mm\b/gi, "$1 millimeters")
    .replace(/(\d)\s*h\b/g, "$1 hours")
    .replace(/\s*×\s*/g, " times ")
    .replace(/₱([\d,]+(?:\.\d+)?)/g, "$1 pesos")
    .replace(/(\d) g\b/g, "$1 grams")
    .replace(/ · /g, ", ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 620);
}
export class Session {
  phase: Phase = "IDLE";
  private io?: AudioIO;
  private generation = 0;
  last = "";
  constructor(
    private setPhase: (p: Phase) => void,
    private meter: (v: number) => void,
  ) {}
  move(p: Phase) {
    if (!canMove(this.phase, p))
      throw Error("Unexpected voice state. Cancel and try again.");
    this.phase = p;
    this.setPhase(p);
  }
  current(id: number) {
    return id === this.generation;
  }
  cancel() {
    this.generation++;
    this.io?.stop();
    this.io = undefined;
    if (
      ![
        "IDLE",
        "COMPLETED",
        "ERROR",
        "UNAVAILABLE",
        "WAITING_FOR_CONFIRMATION",
      ].includes(this.phase)
    )
      void invoke("cancel_voice").catch(() => {});
    this.move("IDLE");
    return this.generation;
  }
  async speak(id: number, text: string, p: Preferences) {
    if (!this.current(id)) return;
    this.last = text;
    if (!p.enabled || p.muted || !p.volume) {
      this.move("COMPLETED");
      return;
    }
    const chunks = spoken(text).match(/.{1,210}(?:[.!?](?=\s|$)|\s|$)/g) || [];
    const load = (s: string) =>
      speech<string>("speak", p.speaker, s, p.rate).catch(() => null);
    let pending = chunks.length ? load(chunks[0]!) : null;
    for (let i = 0; i < chunks.length; i++) {
      this.move("GENERATING_RESPONSE");
      const data = await pending;
      if (!this.current(id)) return;
      if (!data)
        throw Error(
          "Speech unavailable. Check your Windows voice or read the text.",
        );
      pending = i + 1 < chunks.length ? load(chunks[i + 1]!) : null;
      this.io = new AudioIO(this.meter);
      await this.io.play(data, p, () => this.move("SPEAKING"));
      if (!this.current(id)) return;
    }
    this.move("COMPLETED");
  }
  async hear(id: number, p: Preferences, kind: "wake" | "listen" | "test") {
    this.move("INITIALIZING");
    this.io = new AudioIO(this.meter);
    const data = await this.io.capture(
      p,
      kind === "test",
      () => this.move(kind === "wake" ? "WAKE_WORD_LISTENING" : "LISTENING"),
      kind === "wake",
    );
    if (!this.current(id)) return;
    if (kind === "test") {
      this.move("COMPLETED");
      return { text: data, confidence: 1 };
    }
    this.move("TRANSCRIBING");
    if (!p.engine)
      throw Error("Select a Windows speech recognizer in Voice settings.");
    const r = await speech<{ text: string; confidence: number }>(
      kind,
      p.engine,
      data,
    );
    if (!this.current(id)) return;
    return r;
  }
}
