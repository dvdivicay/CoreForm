import { invoke } from "@tauri-apps/api/core";
export type Catalog = {
  voices: string[];
  engines: { id: string; language: string }[];
};
export const defaults = {
  enabled: false,
  greet: false,
  wakeOnLaunch: false,
  notifications: false,
  muted: false,
  review: true,
  mode: "Push to talk",
  shortcut: "F8",
  input: "",
  output: "",
  engine: "",
  speaker: "",
  rate: -1,
  pitch: 0,
  volume: 75,
  silence: 1100,
  timeout: 30,
  retain: "Session",
  model: "",
  preferredMargin: "",
  preferredMaterial: "",
  preferredMethod: "",
};
export type Preferences = typeof defaults;
export function preferences(): Preferences {
  try {
    const raw = JSON.parse(
      window.localStorage.getItem("core.voice.v1") || "{}",
    );
    return {
      ...defaults,
      ...Object.fromEntries(
        Object.entries(defaults)
          .filter(([k, v]) => typeof raw[k] === typeof v)
          .map(([k]) => [k, raw[k]]),
      ),
    };
  } catch {
    return { ...defaults };
  }
}
export function speech<T>(
  action: "catalog" | "speak" | "listen" | "wake",
  name = "",
  data = "",
  rate = 0,
) {
  return invoke<T>("voice", { action, name, data, rate });
}
export function selectVoice(voices: string[]) {
  return (
    voices.find((v) => /george|ryan|hazel.*male/i.test(v)) ||
    voices.find((v) => /david/i.test(v)) ||
    voices[0] ||
    ""
  );
}
export function level(samples: Float32Array) {
  let power = 0;
  for (const s of samples) power += s * s;
  return Math.sqrt(power / samples.length);
}
export class Detector {
  private started = false;
  private voiced = 0;
  private quiet = 0;
  private frames: Float32Array[] = [];
  private noise = 0.003;
  constructor(private silence: number) {}
  add(frame: Float32Array) {
    const rms = level(frame);
    this.frames.push(frame);
    const loud = rms > Math.max(0.009, this.noise * 3);
    if (!this.started && !loud)
      this.noise = Math.min(0.018, this.noise * 0.92 + rms * 0.08);
    if (!this.started && this.frames.length > 12) this.frames.shift();
    if (loud) {
      this.voiced++;
      this.quiet = 0;
    } else {
      this.quiet += 32;
      if (!this.started) this.voiced = 0;
    }
    if (this.voiced >= 3) this.started = true;
    return (
      this.started && (this.quiet >= this.silence || this.frames.length >= 900)
    );
  }
  bytes() {
    const buffer = new DataView(new ArrayBuffer(this.frames.length * 1024));
    let offset = 0;
    for (const frame of this.frames)
      for (const s of frame) {
        buffer.setInt16(
          offset,
          Math.round(Math.min(1, Math.max(-1, s)) * 32767),
          true,
        );
        offset += 2;
      }
    const bytes = new Uint8Array(buffer.buffer);
    let binary = "";
    for (let i = 0; i < bytes.length; i += 8192)
      binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
    return btoa(binary);
  }
}
type Sink = AudioContext & { setSinkId?: (id: string) => Promise<void> };
async function ready(ctx: AudioContext) {
  let timer = 0;
  try {
    await Promise.race([
      ctx.resume(),
      new Promise<never>((_, reject) => {
        timer = window.setTimeout(
          () =>
            reject(
              Error("Audio is blocked. Click the voice button and try again."),
            ),
          4000,
        );
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}
export class AudioIO {
  private controller = new AbortController();
  private stream?: MediaStream;
  private ctx?: AudioContext;
  constructor(private meter: (n: number) => void) {}
  stop() {
    this.controller.abort();
    this.stream?.getTracks().forEach((t) => t.stop());
    this.stream = undefined;
    if (this.ctx?.state !== "closed") void this.ctx?.close();
    this.ctx = undefined;
    this.meter(0);
  }
  async capture(
    p: Preferences,
    test: boolean,
    armed: () => void,
    wake = false,
  ) {
    const { signal } = this.controller;
    if (!navigator.mediaDevices?.getUserMedia)
      throw Error("Microphone access is unavailable. You can type instead.");
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        deviceId: p.input ? { exact: p.input } : undefined,
        channelCount: 1,
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      },
    });
    if (signal.aborted) {
      stream.getTracks().forEach((t) => t.stop());
      throw Error("Cancelled");
    }
    this.stream = stream;
    try {
      const ctx = (this.ctx = new AudioContext({ sampleRate: 16000 }));
      await ctx.audioWorklet.addModule("/core-audio.js");
      await ready(ctx);
      signal.throwIfAborted();
      const work = new AudioWorkletNode(ctx, "core-input");
      const muted = ctx.createGain();
      muted.gain.value = 0;
      ctx
        .createMediaStreamSource(stream)
        .connect(work)
        .connect(muted)
        .connect(ctx.destination);
      const detector = new Detector(
        wake ? Math.min(p.silence, 650) : p.silence,
      );
      armed();
      return await new Promise<string>((resolve, reject) => {
        let peak = 0;
        const timer = wake
          ? undefined
          : setTimeout(
              () => {
                if (test)
                  resolve(
                    peak > 0.008
                      ? "Sound detected."
                      : "No sound detected. Check your input.",
                  );
                else reject(Error("No speech detected. Microphone off."));
              },
              test ? 3000 : p.timeout * 1000,
            );
        signal.addEventListener(
          "abort",
          () => {
            clearTimeout(timer);
            reject(Error("Cancelled"));
          },
          { once: true },
        );
        stream.getAudioTracks()[0].onended = () =>
          reject(Error("Microphone disconnected. Choose another input."));
        work.port.onmessage = ({ data }) => {
          if (signal.aborted) return;
          const rms = level(data);
          peak = Math.max(peak, rms);
          this.meter(Math.min(1, rms * 9));
          if (!test && detector.add(data)) {
            clearTimeout(timer);
            work.port.onmessage = null;
            resolve(detector.bytes());
          }
        };
      });
    } finally {
      this.stop();
    }
  }
  async play(wav: string, p: Preferences, start: () => void) {
    const { signal } = this.controller;
    const ctx: Sink = (this.ctx = new AudioContext());
    try {
      if (p.output) {
        if (!ctx.setSinkId) throw Error("Choose the Windows default output.");
        await ctx.setSinkId(p.output);
      }
      await ready(ctx);
      const source = ctx.createBufferSource();
      source.detune.value = Math.min(2, Math.max(-2, p.pitch)) * 100;
      source.buffer = await ctx.decodeAudioData(
        Uint8Array.from(atob(wav), (c) => c.charCodeAt(0)).buffer,
      );
      signal.throwIfAborted();
      const meter = ctx.createAnalyser(),
        gain = ctx.createGain();
      gain.gain.value = p.volume / 100;
      meter.fftSize = 512;
      source.connect(gain).connect(meter).connect(ctx.destination);
      const samples = new Float32Array(512);
      const tick = () => {
        if (!signal.aborted) {
          meter.getFloatTimeDomainData(samples);
          this.meter(Math.min(1, level(samples) * 8));
          requestAnimationFrame(tick);
        }
      };
      await new Promise<void>((resolve, reject) => {
        signal.addEventListener("abort", () => reject(Error("Cancelled")), {
          once: true,
        });
        source.onended = () => resolve();
        source.start();
        start();
        tick();
      });
    } finally {
      this.stop();
    }
  }
}
