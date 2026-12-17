import { useState, useEffect } from "react";
import { invoke } from "@tauri-apps/api/core";
import type { Commit } from "./Editor";
import { type Row, ledger, money, sum } from "./domain";
import { fresh } from "./schema";
import { reconcile } from "./reconciliation";
import { download } from "./Reports";
import { inspect, mapping } from "./import";
export function Migration({ rows, commit }: { rows: Row[]; commit: Commit }) {
  const [demo, set] = useState(false),
    [error, show] = useState(""),
    [preview, display] = useState<ReturnType<typeof inspect>>(),
    [names, list] = useState<string[]>([]),
    [busy, lock] = useState(false);
  const [enabled, toggle] = useState<string[]>([]);
  const batch = [
      ...(preview?.batch || []),
      ...enabled.flatMap((k) => preview?.plans[k] || []),
    ],
    l = ledger(batch);
  const checks = preview
    ? [...reconcile(preview.refs, rows, batch), ...preview.samples]
    : [];
  const differences = checks.filter((r) => r.Status !== "Match");
  const exportChecks = async (excel: boolean) => {
    try {
      await download(checks, excel);
    } catch (e) {
      show(String(e));
    }
  };
  return (
    <section>
      <h2>CoreForm V2 · review before import</h2>
      <p>
        All 19 worksheets required. Source files remain unchanged. Existing IDs
        are excluded. Review every unmarked row. A recovery snapshot is created
        before posting.
      </p>
      <p className="warn">
        Partial mapping. Opening cash, financing plans, purchase logs, lists and
        settings need separate verification. Formula results are for comparison
        only. Undated master records use the import date. Totals below cover
        staged records only.
      </p>
      <label>
        <input
          type="checkbox"
          disabled={busy}
          checked={demo}
          onChange={() => {
            set(!demo);
            display(undefined);
          }}
        />{" "}
        Include demo-tagged rows in preview only
      </label>
      <input
        key={String(demo)}
        type="file"
        disabled={busy}
        accept=".xlsx"
        onChange={async (e) => {
          const f = e.target.files?.[0];
          if (!f) return;
          display(undefined);
          lock(true);
          show("");
          try {
            if (f.size > 30000000) throw Error("Workbook too large");
            const { Workbook } = await import("exceljs");
            const book = new Workbook();
            await book.xlsx.load(await f.arrayBuffer());
            list(book.worksheets.map((s) => s.name + " (" + s.state + ")"));
            toggle([]);
            display(inspect(book, rows, demo));
          } catch (e) {
            show(String(e));
          } finally {
            lock(false);
          }
        }}
      />
      {error && <p role="status">{error}</p>}
      {busy && <p>Processing…</p>}
      {preview && (
        <>
          <h3>Optional assumptions · verify before selecting</h3>
          {Object.entries(preview.plans).map(([k, items]) => (
            <details key={k}>
              <summary>{k}</summary>
              <pre>{JSON.stringify(items, null, 2)}</pre>
              <label>
                <input
                  type="checkbox"
                  disabled={busy}
                  checked={enabled.includes(k)}
                  onChange={() =>
                    toggle(
                      enabled.includes(k)
                        ? enabled.filter((a) => a !== k)
                        : [...enabled, k],
                    )
                  }
                />
                Include {k}
              </label>
            </details>
          ))}
          <p>{names.join(" · ")}</p>
          <details>
            <summary>Column mapping · _ means skipped</summary>
            {Object.entries(mapping).map(([s, [k, h, , fields]]) => (
              <p key={s}>
                {s} row {h} → {k} · {fields}
              </p>
            ))}
          </details>
          <h3>
            {batch.length} staged · {preview.skipped.length} demo excluded ·{" "}
            {preview.issues.length} exceptions
          </h3>
          <p>
            Orders {money(sum(l.all("Orders"), l.value))} · Net payments{" "}
            {money(sum(l.all("Payments"), l.net))} · Expenses{" "}
            {money(sum(l.all("Expenses"), (a) => a.amount))} · Earned{" "}
            {money(sum(l.all("Orders").filter(l.recognized), l.value))} ·
            Remaining {sum(l.all("Spools"), l.stock) / 1000} g
          </p>
          <p>
            Financing {money(sum(l.all("Financing"), l.financing))} · Receivable{" "}
            {money(
              sum(l.all("Orders").filter(l.recognized), (o) =>
                Math.max(0, l.balance(o)),
              ),
            )}
          </p>
          {checks.length > 0 && (
            <section>
              <h3>
                Reconciliation · {differences.length} of {checks.length} checks
                need review
              </h3>
              <p>
                Workbook values may be stale. Projected amounts include existing
                records and selected rows. Excluded IDs can still match existing
                records. Sample costs use workbook assumptions. Matches do not
                establish full parity.
              </p>
              <button onClick={() => exportChecks(false)}>CSV</button>{" "}
              <button onClick={() => exportChecks(true)}>Excel</button>
              <details>
                <summary>Compare amounts and stock</summary>
                <table>
                  <thead>
                    <tr>
                      {Object.keys(checks[0]).map((k) => (
                        <th key={k}>{k}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {[
                      ...differences,
                      ...checks.filter((r) => r.Status === "Match"),
                    ].map((r, i) => (
                      <tr key={i}>
                        {Object.entries(r).map(([k, v]) => (
                          <td key={k}>{v}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </details>
            </section>
          )}
          {preview.issues.map((s, i) => (
            <p key={i}>{s}</p>
          ))}
          {batch.map((r, i) => (
            <details key={i}>
              <summary>
                {r.source} · {r.id} · {r.name || r.type}
              </summary>
              <pre>{JSON.stringify(r, null, 2)}</pre>
            </details>
          ))}
          <button
            className="primary"
            disabled={busy || demo || !batch.length}
            onClick={async () => {
              if (
                !confirm(
                  `Post ${batch.length} staged records? ${preview.issues.length} exceptions will be excluded and ${differences.length} checks still need review.`,
                )
              )
                return;
              lock(true);
              try {
                const batchId = crypto.randomUUID();
                await commit([
                  ...batch.map((r) => ({ ...r, importBatch: batchId })),
                  {
                    ...fresh("Imports"),
                    id: batchId,
                    name: "V2 · " + batch.length + " rows",
                    notes: [
                      ...preview.issues,
                      ...differences.map((r) =>
                        [r.Source, r.Metric, r.Status, r.Difference].join(
                          " · ",
                        ),
                      ),
                    ].join("\n"),
                  },
                ]);
                display(undefined);
                show("Batch saved locally");
              } catch (e) {
                show(String(e));
              } finally {
                lock(false);
              }
            }}
          >
            Import staged rows
          </button>
        </>
      )}
    </section>
  );
}
export function Recovery({ update }: { update: (r: Row[]) => void }) {
  const [names, list] = useState<string[]>([]),
    [message, show] = useState(""),
    [location, path] = useState("");
  const call = <T,>(action: string, name = "") =>
    invoke<T>("backup", { action, name });
  const refresh = () =>
    call<string>("location")
      .then((a) => {
        path(a);
        return call<string[]>("history");
      })
      .then((a) => list(a.sort().reverse()))
      .catch((e) => show(String(e)));
  useEffect(() => {
    void refresh();
  }, []);
  return (
    <section>
      <h2>Local snapshots</h2>
      <p>
        SQLite · schema 2 · {location}. Copy verified snapshots to a separate
        drive for device failure protection.
      </p>
      <button
        onClick={() =>
          invoke("folder")
            .then(refresh)
            .catch((e) => show(String(e)))
        }
      >
        Choose folder
      </button>{" "}
      <button
        onClick={() =>
          call("local")
            .then(refresh)
            .catch((e) => show(String(e)))
        }
      >
        Use local recovery folder
      </button>{" "}
      <button
        className="primary"
        onClick={async () => {
          try {
            await call("create");
            await refresh();
            show("Snapshot verified");
          } catch (e) {
            show(String(e));
          }
        }}
      >
        Create backup
      </button>
      <p role="status">{message}</p>
      {names.map((name) => {
        const stamp = new Date(
          parseInt(name.replace("auto-", "")),
        ).toLocaleString("en-PH", { timeZone: "Asia/Manila" });
        return (
          <div key={name} className="pair">
            {stamp}
            <button
              onClick={async () => {
                try {
                  const manifest = await call<{
                    records: number;
                    files: number;
                  }>("preview", name);
                  if (
                    confirm(
                      stamp +
                        " · " +
                        manifest.records +
                        " records · " +
                        manifest.files +
                        " files · schema 2. Recovery snapshot created. Replace current records?",
                    )
                  ) {
                    update(await call<Row[]>("restore", name));
                    show("Restored and verified");
                  }
                  await refresh();
                } catch (e) {
                  show(String(e));
                }
              }}
            >
              Verify & restore
            </button>
          </div>
        );
      })}
    </section>
  );
}
