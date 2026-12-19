import { useState, useEffect } from "react";
import { speech, type Preferences, type Catalog } from "./audio";
import { listModels } from "./providers";

export type Patch = (changes: Partial<Preferences>) => void;
export function Models({
  prefs,
  update,
  busy,
  show,
}: {
  prefs: Preferences;
  update: Patch;
  busy: boolean;
  show: (s: string) => void;
}) {
  const [models, set] = useState<string[]>([]);
  return (
    <>
      <p>
        Only a selected local model receives questions, the active task name and
        generic status labels. No database rows. Your choice is stored on this
        device.
      </p>
      <button
        disabled={busy}
        onClick={async () => {
          try {
            const names = await listModels();
            set(names);
            if (!names.includes(prefs.model)) update({ model: "" });
            show(
              names.length
                ? "Choose a local model."
                : "No local models installed.",
            );
          } catch {
            set([]);
            update({ model: "" });
            show(
              "Ollama unavailable on this device. Offline tools remain available.",
            );
          }
        }}
      >
        Find local models
      </button>
      <label>
        Provider
        <select
          value={prefs.model}
          disabled={busy}
          onChange={(e) => {
            update({ model: e.target.value });
            show("");
          }}
        >
          <option value="">Offline lookup</option>
          {[...new Set([prefs.model, ...models])].filter(Boolean).map((m) => (
            <option key={m} value={m}>
              Ollama · {m}
            </option>
          ))}
        </select>
      </label>
    </>
  );
}
export function VoiceSettings({
  prefs: p,
  update,
  test,
  show,
  busy,
  clear,
}: {
  prefs: Preferences;
  update: Patch;
  test: (kind: string) => void;
  show: (s: string) => void;
  busy: boolean;
  clear: () => void;
}) {
  const [catalog, set] = useState<Catalog>({ engines: [], voices: [] });
  const [devices, list] = useState<MediaDeviceInfo[]>([]);
  useEffect(() => {
    let active = true;
    if (!busy)
      speech<Catalog>("catalog")
        .then((c) => {
          if (active && c.engines) set(c);
        })
        .catch(() => {
          if (active) show("Windows speech unavailable. Typing still works.");
        });
    const refresh = () =>
      navigator.mediaDevices
        ?.enumerateDevices()
        .then((d) => {
          if (active) list(d);
        })
        .catch(() => {});
    refresh();
    navigator.mediaDevices?.addEventListener("devicechange", refresh);
    return () => {
      active = false;
      navigator.mediaDevices?.removeEventListener("devicechange", refresh);
    };
  }, [busy]);
  function toggle(key: keyof Preferences, label: string) {
    return (
      <label className="voiceToggle">
        <input
          type="checkbox"
          checked={!!p[key]}
          onChange={(e) => update({ [key]: e.target.checked })}
        />
        {label}
      </label>
    );
  }
  function select(
    key: keyof Preferences,
    label: string,
    choices: (string | string[])[],
  ) {
    return (
      <label>
        {label}
        <select
          value={String(p[key])}
          onChange={(e) => update({ [key]: e.target.value })}
        >
          {choices.map((c) => {
            const [id, name] = typeof c === "string" ? [c, c] : c;
            return (
              <option value={id} key={id}>
                {name}
              </option>
            );
          })}
        </select>
      </label>
    );
  }
  function slider(
    key: keyof Preferences,
    label: string,
    min: number,
    max: number,
    step: number,
  ) {
    return (
      <label>
        {label} · {String(p[key])}
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={Number(p[key])}
          onChange={(e) => update({ [key]: Number(e.target.value) })}
        />
      </label>
    );
  }
  const device = (kind: string) => [
    ["", "Windows default"],
    ...devices
      .filter((d) => d.kind === kind && d.deviceId && d.deviceId !== "default")
      .map((d, i) => [d.deviceId, d.label || "Device " + (i + 1)]),
  ];
  return (
    <div className="voiceSettings">
      <h2>Core Voice Intelligence</h2>
      <p>
        Local audio stays in memory. Automatic wake listening pauses outside
        Studio and in record dialogs. A wake phrase does not identify the
        speaker.
      </p>
      {toggle("enabled", "Enable voice interaction")}
      {toggle("wakeOnLaunch", "Listen for Hey Core on launch")}
      {toggle("review", "Review transcripts before sending")}
      {select("mode", "Activation", [
        "Push to talk",
        "Wake word",
        "Continuous",
      ])}
      <p>
        Say “Hey Core” or “Okay Core” separately. Wait for Listening before
        asking. With launch listening enabled, closing Core resumes wake mode.
        Stop pauses it until Resume or restart.
      </p>
      {select("shortcut", "Studio shortcut", ["F6", "F7", "F8", "F9", "F10"])}
      {select("input", "Microphone", device("audioinput"))}
      {select("engine", "Language and recognition model", [
        ["", "Automatic · English preferred"],
        ...catalog.engines.map((r) => [r.id, r.language + " · " + r.id]),
      ])}
      {slider("silence", "End silence (ms)", 500, 2400, 100)}
      {slider("timeout", "Listen timeout (seconds)", 10, 90, 5)}
      <div className="voiceActions">
        <button disabled={!p.enabled || busy} onClick={() => test("test")}>
          Test microphone
        </button>
        <button disabled={!p.enabled || busy} onClick={() => test("recognize")}>
          Test recognition
        </button>
      </div>
      <h3>Spoken replies</h3>
      {select("speaker", "Windows voice", [
        ["", "Automatic · measured male"],
        ...catalog.voices,
      ])}
      {select("output", "Output device", device("audiooutput"))}
      {slider("rate", "Rate", -5, 5, 1)}
      {slider("pitch", "Pitch (semitones, also changes speed)", -2, 2, 0.25)}
      {slider("volume", "Volume (%)", 0, 100, 5)}
      {toggle("muted", "Mute Core")}
      {toggle("greet", "Speak a startup briefing")}
      {toggle("notifications", "Speak save confirmations")}
      <button
        disabled={!p.enabled || busy || p.muted || !p.volume}
        onClick={() => test("speaker")}
      >
        Test speaker
      </button>
      <h3>Local intelligence</h3>
      <Models prefs={p} update={update} busy={busy} show={show} />
      <h3>Workflow preferences</h3>
      <p>
        Used only for Core previews. Leave a field blank to use Studio settings
        or have Core ask.
      </p>
      <label>
        Preferred margin (%)
        <input
          type="number"
          min="0"
          max="99"
          value={p.preferredMargin}
          onChange={(e) => update({ preferredMargin: e.target.value })}
        />
      </label>
      {select("preferredMaterial", "Usual material", [
        ["", "Ask me"],
        "PLA",
        "PETG",
        "ABS",
        "TPU",
        "ASA",
        "Nylon",
      ])}
      {select("preferredMethod", "Usual payment method", [
        ["", "Ask me"],
        "Cash",
        "GCash",
        "Maya",
        "Bank Transfer",
        "Credit Card",
      ])}
      <button
        onClick={() =>
          update({
            preferredMargin: "",
            preferredMethod: "",
            preferredMaterial: "",
          })
        }
      >
        Clear workflow preferences
      </button>
      <h3>Privacy</h3>
      {select("retain", "Conversation history", ["Session", "Clear on close"])}
      <button onClick={clear}>Delete current conversation</button>
      <p>
        History stays in memory for up to 30 turns. Voice settings are stored
        locally. Typed input remains available at all times.
      </p>
    </div>
  );
}
