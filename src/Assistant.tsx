import { useState, useEffect, useRef, useMemo } from "react";
import { Sparkles, Trash2, X, Send } from "lucide-react";
import { Modal } from "./ui";
import type { Row } from "./domain";
import { answer, signals, prompts, type Answer } from "./assistantTools";
import { listModels, ollama, offline } from "./providers";
type Item = { q: string; result: Answer; priority?: string; source: string };
export function Assistant({
  rows,
  page,
  suggest,
  question,
  close,
  edit,
}: {
  rows: Row[];
  page: string;
  suggest: (priority: string) => void;
  question: string | null;
  close: () => void;
  edit: (r: Row, lines: Row[]) => void;
}) {
  const [model, setModel] = useState(""),
    [models, list] = useState<string[]>([]),
    [text, set] = useState(""),
    [context, pick] = useState(""),
    [messages, history] = useState<Item[]>([]),
    [status, show] = useState(""),
    [busy, lock] = useState(false);
  const generation = useRef(0),
    end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (question !== null) set(question);
  }, [question]);
  useEffect(() => {
    end.current?.scrollIntoView?.({ block: "nearest" });
  }, [messages, busy, question]);
  useEffect(() => {
    generation.current++;
    history([]);
    suggest("");
    pick("");
    lock(false);
  }, [rows, suggest]);
  const open = question !== null;
  const actions = useMemo(() => (open ? signals(rows) : []), [rows, open]);
  if (!open) return null;
  async function send(q: string) {
    if (busy || !q.trim()) return;
    const request = ++generation.current;
    lock(true);
    set("");
    show("");
    let provider = model ? ollama(model) : offline;
    let source = model ? "Ollama · " + model : "Offline lookup";
    try {
      let choice;
      try {
        choice = await provider.select(q, actions);
      } catch {
        if (request !== generation.current) return;
        show("Local model unavailable. Using offline lookup.");
        setModel("");
        source = "Offline lookup";
        provider = offline;
        choice = await provider.select(q, actions);
      }
      if (request !== generation.current) return;
      const result = answer(rows, choice.task, q, context);
      suggest(choice.priority || "");
      history((items) => [
        ...items,
        { q, source, result, priority: choice.priority },
      ]);
    } catch {
      show("Could not answer. Check the selected record.");
    } finally {
      if (request === generation.current) lock(false);
    }
  }
  return (
    <Modal label="CoreForm AI" className="assistant" close={close}>
      <header>
        <Sparkles />
        <h2>CoreForm AI</h2>
        <button
          aria-label="Clear conversation"
          onClick={() => {
            generation.current++;
            lock(false);
            history([]);
            suggest("");
            set("");
            show("");
          }}
        >
          <Trash2 />
        </button>
        <button aria-label="Close assistant" onClick={close}>
          <X />
        </button>
      </header>
      <details>
        <summary>
          {model ? "Ollama · " + model : "Offline lookup · AI off"}
        </summary>
        <p>
          Selecting a local model sends your questions and status labels to
          Ollama on this device. No database rows are sent. Use a trusted local
          runtime. Model choices reset at restart.
        </p>
        <button
          disabled={busy}
          onClick={async () => {
            try {
              const names = await listModels();
              list(names);
              if (!names.includes(model)) {
                setModel("");
                suggest("");
              }
              show(
                names.length
                  ? "Choose a local model."
                  : "No local models installed.",
              );
            } catch {
              list([]);
              suggest("");
              setModel("");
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
            disabled={busy}
            value={model}
            onChange={(e) => {
              setModel(e.target.value);
              suggest("");
              show("");
            }}
          >
            <option value="">Offline lookup</option>
            {models.map((m) => (
              <option key={m} value={m}>
                Ollama · {m}
              </option>
            ))}
          </select>
        </label>
      </details>
      <div className="transcript" aria-live="polite">
        {!messages.length && (
          <>
            <h3>{page} · Ask your studio</h3>
            <p>Check records or prepare a draft. Only you can save changes.</p>
            <h3>Studio checks · rule based</h3>
            {actions.map((a) => (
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
                {r.draft ||
                r.heading.includes("draft") ||
                r.heading.includes("suggestion")
                  ? "Template"
                  : "Read-only"}
              </small>
              <strong>{r.heading}</strong>
              {r.value && <b>{r.value}</b>}
              <div>{r.body}</div>
              {priority && <p>AI-selected priority · {priority}</p>}
              {r.draft && (
                <button
                  className="primary"
                  onClick={() => {
                    const [quote, line] = r.draft!;
                    close();
                    edit(quote, [line]);
                  }}
                >
                  Review draft
                </button>
              )}
            </div>
          </div>
        ))}
        {busy && <p>Reading studio data…</p>}
        <div ref={end} />
      </div>
      {status && <small role="status">{status}</small>}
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
          send(text);
        }}
      >
        <input
          autoFocus
          maxLength={400}
          aria-label="Question"
          placeholder="Ask about your business…"
          value={text}
          onChange={(e) => set(e.target.value)}
        />
        <button
          className="primary"
          disabled={busy || !text.trim()}
          aria-label="Send"
        >
          <Send />
        </button>
      </form>
    </Modal>
  );
}
