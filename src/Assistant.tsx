import { useEffect, useRef, useState, useMemo } from "react";
import {
  Mic,
  Settings2,
  Trash2,
  X,
  Send,
  Square,
  RotateCcw,
  Volume2,
  VolumeX,
  ChevronLeft,
} from "lucide-react";
import { Modal } from "./ui";
import type { Row } from "./domain";
import { prompts, signals } from "./assistantTools";
import { converse, empty, greeting, type Reply } from "./conversation";
import { preferences, speech, selectVoice, type Catalog } from "./audio";
import { Session, voiceCommand, type Phase } from "./voiceSession";
import { Models, VoiceSettings, type Patch } from "./VoiceSettings";
import { ollama } from "./providers";
import "./voice.css";
import { Welcome } from "./Welcome";

type Item = { q: string; result: Reply; source: string; priority?: string };
export function Assistant({
  rows,
  page,
  suggest,
  question,
  close,
  edit,
  navigate,
  openPanel,
  notification,
  welcome = false,
  enter,
  blocked = false,
}: {
  rows: Row[];
  page: string;
  suggest: (p: string) => void;
  question: string | null;
  close: () => void;
  edit: (r: Row, lines: Row[]) => void;
  navigate?: (route: NonNullable<Reply["route"]>) => void;
  openPanel?: () => void;
  notification?: string;
  welcome?: boolean;
  enter?: () => void;
  blocked?: boolean;
}) {
  const [prefs, save] = useState(preferences);
  const [paused, pause] = useState(false);
  const [focused, focus] = useState(
    () => document.hasFocus() && !document.hidden,
  );
  const automatic =
    prefs.enabled &&
    prefs.wakeOnLaunch &&
    prefs.mode === "Wake word" &&
    !paused;
  const [messages, history] = useState<Item[]>([]);
  const [phase, setPhase] = useState<Phase>("IDLE");
  const [status, show] = useState("");
  const [text, set] = useState("");
  const [context, pick] = useState("");
  const [settings, configure] = useState(false);
  const [preview, transcript] = useState("");
  const [energy, meter] = useState(0);
  const [session] = useState(() => new Session(setPhase, meter));
  const memory = useRef(empty()),
    end = useRef<HTMLDivElement>(null),
    greeted = useRef(false);
  const auto = useRef(false);
  const viaWake = useRef(false);
  const open = question !== null;
  const checks = useMemo(() => (open ? signals(rows) : []), [rows, open]);
  const busy = ![
    "IDLE",
    "WAITING_FOR_CONFIRMATION",
    "ERROR",
    "UNAVAILABLE",
    "COMPLETED",
  ].includes(phase);
  const listening = phase === "LISTENING" || phase === "WAKE_WORD_LISTENING";
  function stop() {
    session.cancel();
    show("");
  }
  function halt() {
    pause(true);
    stop();
  }
  function clear() {
    stop();
    history([]);
    pick("");
    set("");
    transcript("");
    memory.current = empty();
    suggest("");
    session.last = "";
  }
  function dismiss() {
    if (prefs.retain === "Clear on close") clear();
    else stop();
    configure(false);
    transcript("");
    close();
  }
  const update: Patch = (patch) => {
    stop();
    const next = { ...prefs, ...patch };
    if (patch.wakeOnLaunch === true) {
      next.enabled = true;
      next.mode = "Wake word";
      pause(false);
    }
    if (!next.enabled || next.mode !== "Wake word") next.wakeOnLaunch = false;
    if (patch.model !== undefined) suggest("");
    save(next);
    try {
      window.localStorage.setItem("core.voice.v1", JSON.stringify(next));
    } catch {
      show("Cannot persist voice preferences.");
    }
  };
  function fail(id: number, e: unknown) {
    if (!session.current(id)) return;
    const permission =
      e instanceof DOMException &&
      [
        "NotAllowedError",
        "NotFoundError",
        "NotReadableError",
        "OverconstrainedError",
      ].includes(e.name);
    session.move(permission ? "UNAVAILABLE" : "ERROR");
    show(
      permission
        ? "Microphone unavailable. Check permission and device selection."
        : e instanceof Error
          ? e.message
          : typeof e === "string"
            ? e
            : "Voice unavailable. You can type instead.",
    );
  }
  async function resolveVoice(id: number) {
    if (!prefs.enabled || (prefs.engine && prefs.speaker)) return prefs;
    const c = await speech<Catalog>("catalog");
    if (!session.current(id)) throw Error("Cancelled");
    const engine =
      c.engines.find((x) => x.language === "en-US") || c.engines[0];
    return {
      ...prefs,
      engine: prefs.engine || engine?.id || "",
      speaker: prefs.speaker || selectVoice(c.voices),
    };
  }
  async function say(text: string, id = session.cancel()) {
    if (!session.current(id)) return;
    session.move("GENERATING_RESPONSE");
    try {
      await session.speak(id, text, await resolveVoice(id));
    } catch (e) {
      fail(id, e);
    }
  }
  async function send(raw: string, spoken = false) {
    const q = raw.trim().slice(0, 400);
    if (!q) return;
    const id = session.cancel();
    show("");
    set("");
    transcript("");
    const cmd = voiceCommand(q);
    if (cmd) {
      if (cmd === "stop") {
        memory.current.pending = undefined;
        pause(true);
      }
      if (cmd === "mute" || cmd === "unmute") update({ muted: cmd === "mute" });
      if (cmd === "repeat" && session.last) await say(session.last, id);
      else
        show(
          cmd === "stop"
            ? "Microphone off."
            : cmd === "repeat"
              ? "No previous reply."
              : cmd === "mute"
                ? "Core muted."
                : "Core unmuted.",
        );
      return;
    }
    session.move("UNDERSTANDING");
    try {
      let choice: { task?: string; priority?: string } = {};
      let source = "Offline lookup";
      if (prefs.model) {
        try {
          choice = await ollama(prefs.model).select(q, checks);
          source = "Ollama · " + prefs.model;
        } catch {
          if (!session.current(id)) return;
          show("Local model unavailable. Using offline lookup.");
        }
      }
      if (!session.current(id)) return;
      session.move("EXECUTING_TOOL");
      const result = converse(rows, q, memory.current, choice.task, context);
      suggest(choice.priority || "");
      history((items) => [
        ...items.slice(-29),
        { q, result, source, priority: choice.priority },
      ]);
      if (result.route) navigate?.(result.route);
      const response =
        result.heading +
        ". " +
        (result.value ? result.value + ". " : "") +
        result.body +
        (choice.priority ? " Suggested priority. " + choice.priority : "");
      await say(response, id);
      if (!session.current(id) || session.phase === "ERROR") return;
      if (result.draft) {
        session.move("WAITING_FOR_CONFIRMATION");
        return;
      }
      if (spoken && prefs.enabled && prefs.mode !== "Push to talk") {
        await new Promise((resolve) => setTimeout(resolve, 380));
        if (session.current(id)) void listen();
      }
    } catch (e) {
      fail(id, e);
    }
  }
  async function listen(kind = "normal") {
    const id = session.cancel();
    show("");
    transcript("");
    if (!prefs.enabled) {
      configure(true);
      show("Enable voice interaction before starting the microphone.");
      return;
    }
    if (kind === "speaker") {
      await say("Good day, Jay. Core is ready. How can I help?", id);
      return;
    }
    try {
      session.move("INITIALIZING");
      const config = kind === "test" ? prefs : await resolveVoice(id);
      if (!session.current(id)) return;
      if (!config.engine && kind !== "test")
        throw Error("No local recognition engine. Use typed input.");
      if (kind === "normal" && prefs.mode === "Wake word") {
        while (session.current(id)) {
          const wake = await session.hear(id, config, "wake");
          if (!wake) return;
          if (
            wake.confidence >= 0.62 &&
            /^(hey|okay) core[.!]?$/i.test(wake.text)
          )
            break;
        }
        if (!session.current(id)) return;
        if (!open) {
          viaWake.current = true;
          openPanel?.();
        }
        session.move("COMPLETED");
        const previous = session.last;
        await say("Listening.", id);
        if (session.current(id)) session.last = previous;
        if (!session.current(id) || session.phase === "ERROR") return;
      }
      const r = await session.hear(
        id,
        config,
        kind === "test" ? "test" : "listen",
      );
      if (!r) return;
      if (kind === "test") {
        show(r.text);
        return;
      }
      if (!r.text)
        throw Error("I didn't catch that. Try again or type your question.");
      const heard = r.text.slice(0, 400);
      transcript(heard);
      if (kind === "recognize") {
        session.move("COMPLETED");
        show("Recognition test · " + heard);
        return;
      }
      if (voiceCommand(heard)) {
        await send(heard, true);
        return;
      }
      if (config.review || r.confidence < 0.45) {
        set(heard);
        session.move("WAITING_FOR_CONFIRMATION");
        show("Check the transcript, then press Send.");
        return;
      }
      await send(heard, true);
    } catch (e) {
      fail(id, e);
    }
  }
  useEffect(() => {
    session.cancel();
    history([]);
    suggest("");
    memory.current = empty();
    session.last = "";
    pick("");
    transcript("");
    set("");

    return () => {
      session.cancel();
    };
  }, [rows, suggest]);
  useEffect(() => {
    if (open || blocked || !focused) return;
    const intro = !greeted.current;
    greeted.current = true;
    const start = async () => {
      const id = session.cancel();
      if (intro && prefs.enabled && prefs.greet && !prefs.muted)
        await say(greeting(rows), id);
      if (
        automatic &&
        session.current(id) &&
        document.hasFocus() &&
        !document.hidden
      )
        void listen();
    };
    if (intro || automatic) void start();
  }, [open, blocked, focused, prefs, paused, rows]);
  useEffect(() => {
    if (
      notification === "Saved locally" &&
      prefs.notifications &&
      prefs.enabled &&
      !prefs.muted &&
      !open &&
      !automatic
    )
      void say("Saved locally.");
  }, [notification]);
  useEffect(() => {
    if (open) {
      set(question);
      if (auto.current) {
        auto.current = false;
        void listen();
      } else if (!viaWake.current) stop();
      viaWake.current = false;
    }
  }, [question]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (
        !prefs.enabled ||
        e.repeat ||
        e.key !== prefs.shortcut ||
        blocked ||
        (!open && !welcome && document.querySelector("dialog[open]"))
      )
        return;
      e.preventDefault();
      if (!open) {
        if (listening) {
          halt();
          return;
        }
        auto.current = true;
        openPanel?.();
      } else if (listening) halt();
      else if (!settings) void listen();
    };
    const blur = () => {
      focus(false);
      if (session.phase !== "IDLE") stop();
    };
    const resume = () => focus(!document.hidden && document.hasFocus());
    const visibility = () => (document.hidden ? blur() : resume());
    window.addEventListener("focus", resume);
    document.addEventListener("visibilitychange", visibility);
    window.addEventListener("keydown", key);
    window.addEventListener("blur", blur);
    return () => {
      window.removeEventListener("keydown", key);
      window.removeEventListener("blur", blur);
      window.removeEventListener("focus", resume);
      document.removeEventListener("visibilitychange", visibility);
    };
  });
  useEffect(() => {
    end.current?.scrollIntoView?.({ block: "nearest" });
  }, [messages, phase]);
  useEffect(() => {
    if (blocked) stop();
  }, [blocked]);
  const retry = () => {
    if (paused) pause(false);
    else void listen();
  };
  if (welcome && !open && enter)
    return (
      <Welcome
        {...{ rows, prefs, phase, status, energy, enter, retry }}
        paused={!focused}
        stop={halt}
        setWake={(v) => update({ wakeOnLaunch: v })}
        setGreeting={(v) => {
          if (v) greeted.current = false;
          update(
            v
              ? {
                  enabled: true,
                  greet: true,
                  muted: false,
                  volume: prefs.volume || 75,
                }
              : { greet: false },
          );
        }}
      />
    );
  if (!open) {
    if (blocked) return null;
    if (busy)
      return (
        <button className="coreStop" data-phase={phase} onClick={halt}>
          <Square />
          {phase === "WAKE_WORD_LISTENING"
            ? "Hey Core active · Stop"
            : phase === "TRANSCRIBING"
              ? "Checking wake phrase · Stop"
              : "Stop Core"}
        </button>
      );
    if (prefs.wakeOnLaunch)
      return (
        <button className="coreStop" onClick={retry}>
          <Mic />
          {status || "Hey Core paused"} · Resume
        </button>
      );
    return null;
  }
  return (
    <Modal label="CoreForm AI" className="assistant" close={dismiss}>
      <header>
        <button
          aria-label={settings ? "Back to conversation" : "Voice settings"}
          onClick={() => {
            stop();
            configure(!settings);
          }}
        >
          {settings ? <ChevronLeft /> : <Settings2 />}
        </button>
        <h2>CoreForm AI</h2>
        <button aria-label="Clear conversation" onClick={clear}>
          <Trash2 />
        </button>
        <button aria-label="Close assistant" onClick={dismiss}>
          <X />
        </button>
      </header>
      <div className="voiceDeck" data-phase={phase}>
        <div
          className="coreOrb"
          aria-hidden="true"
          style={{ transform: "scale(" + (1 + energy * 0.18) + ")" }}
        >
          <i />
          <i />
          <i />
          <b />
        </div>
        <div>
          <strong>CORE</strong>
          <small aria-live="polite">
            {phase === "WAKE_WORD_LISTENING"
              ? "Say “Hey Core”"
              : phase.replaceAll("_", " ").toLowerCase()}
          </small>
          <small>
            {listening
              ? "Microphone active"
              : phase === "INITIALIZING"
                ? "Starting mic"
                : "Mic off"}{" "}
            · {prefs.enabled ? prefs.shortcut : "Voice disabled"}
          </small>
        </div>
        <button
          className="primary"
          disabled={settings && !busy}
          title={busy ? "Stop Core" : prefs.mode}
          aria-label={busy ? "Stop Core" : "Start voice"}
          onClick={() => (busy ? halt() : listen())}
        >
          {busy ? <Square /> : <Mic />}
        </button>
        <button
          aria-label={prefs.muted ? "Unmute" : "Mute"}
          onClick={() => update({ muted: !prefs.muted })}
        >
          {prefs.muted ? <VolumeX /> : <Volume2 />}
        </button>
        <button
          aria-label="Repeat reply"
          disabled={!session.last || !prefs.enabled || prefs.muted}
          onClick={() => say(session.last)}
        >
          <RotateCcw />
        </button>
      </div>
      {status && (
        <small role="status" className="voiceNotice">
          {status}
        </small>
      )}
      {settings ? (
        <VoiceSettings
          {...{ prefs, update, busy, show, clear }}
          test={listen}
        />
      ) : (
        <>
          <details>
            <summary>
              {prefs.model
                ? "Ollama · " + prefs.model
                : "Offline lookup · AI off"}
            </summary>
            <Models {...{ prefs, update, busy, show }} />
          </details>
          <div className="transcript" aria-live="polite">
            {!messages.length && (
              <>
                <h3>{page} · Ask your studio</h3>
                <p>
                  Welcome, Jay. Ask about your workshop, compare periods or
                  prepare a draft.
                </p>
                <h3>Studio checks · rule based</h3>
                {checks.map((a) => (
                  <p key={a}>{a}</p>
                ))}
              </>
            )}
            {messages.map(({ q, result: r, source, priority }, i) => (
              <div key={i}>
                <div className="question">{q}</div>
                <div className="answer">
                  <small>
                    {source} ·{" "}
                    {r.draft || /draft|suggestion/i.test(r.heading)
                      ? "Template"
                      : "Read-only"}
                  </small>
                  <strong>{r.heading}</strong>
                  {r.value && <b>{r.value}</b>}
                  <div>{r.body}</div>
                  {priority && <p>AI-selected priority · {priority}</p>}
                  {r.route && (
                    <button
                      onClick={() => {
                        navigate?.(r.route!);
                        dismiss();
                      }}
                    >
                      View {r.route.page}
                    </button>
                  )}
                  {r.draft && (
                    <button
                      className="primary"
                      onClick={() => {
                        const [record, ...lines] = r.draft!;
                        dismiss();
                        edit(
                          { ...record },
                          lines.map((line) => ({ ...line })),
                        );
                      }}
                    >
                      Review draft
                    </button>
                  )}
                </div>
              </div>
            ))}
            <div ref={end} />
          </div>
          <div className="prompts">
            {(prompts[page] || prompts.Dashboard).map((q) => (
              <button disabled={busy} key={q} onClick={() => send(q)}>
                {q}
              </button>
            ))}
          </div>
          <select
            aria-label="Draft context"
            value={context}
            onChange={(e) => pick(e.target.value)}
          >
            <option value="">Context · choose product or order</option>
            {rows
              .filter(
                (r) =>
                  ["Products", "Orders"].includes(r.kind) &&
                  r.status !== "Archived",
              )
              .map((r) => (
                <option key={r.id} value={r.id}>
                  {r.kind} · {r.name} · {r.id}
                </option>
              ))}
          </select>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void send(text, !!preview);
            }}
          >
            <input
              autoFocus
              maxLength={400}
              aria-label="Question"
              placeholder="Ask Core or edit your transcript"
              value={text}
              onChange={(e) => set(e.target.value)}
            />
            <button
              className="primary"
              disabled={!text.trim()}
              aria-label="Send"
            >
              <Send />
            </button>
          </form>
        </>
      )}
    </Modal>
  );
}
