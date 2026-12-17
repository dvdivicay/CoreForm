import { schedule } from "./schedule";
import { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  HashRouter,
  NavLink,
  useLocation,
  useNavigate,
} from "react-router-dom";
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  getPaginationRowModel,
  flexRender,
  type ColumnDef,
} from "@tanstack/react-table";
import { invoke } from "@tauri-apps/api/core";
import {
  PanelLeft,
  Plus,
  SunMoon,
  Database,
  Search,
  ArrowUpDown,
} from "lucide-react";
import { type Row, ledger, today } from "./domain";
import { groups, fresh, locked, settings, machine } from "./schema";
import { Editor, convert } from "./Editor";
import { Reports, Paper, describe, summary } from "./Reports";
import { Attachments } from "./Attachments";
import { Calculator } from "./Calculator";
import { Recovery, Migration } from "./Transfer";
import "@fontsource-variable/inter/index.css";
import "@fontsource-variable/manrope/index.css";
import "@fontsource/jetbrains-mono/400.css";
import "./style.css";
const columns: ColumnDef<Row>[] = [
  {
    accessorKey: "id",
    header: "Reference",
    cell: (c) => <code>{String(c.getValue())}</code>,
  },
  { accessorKey: "date", header: "Date" },
  {
    id: "name",
    accessorFn: (r) =>
      r.name || r.sale || r.job || r.spool || r.account || r.type,
    header: "Details",
  },
  {
    id: "state",
    accessorFn: (r) => r.status || r.type || r.method,
    header: "Status / type",
  },
  { accessorKey: "summary", header: "Overview" },
];
function Grid({ data, select }: { data: Row[]; select: (r: Row) => void }) {
  const t = useReactTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    autoResetPageIndex: false,
  });
  return (
    <section>
      <table>
        <thead>
          {t.getHeaderGroups().map((g) => (
            <tr key={g.id}>
              {g.headers.map((h) => (
                <th key={h.id}>
                  <button onClick={h.column.getToggleSortingHandler()}>
                    {String(h.column.columnDef.header)}
                    <ArrowUpDown />
                  </button>
                </th>
              ))}
              <th />
            </tr>
          ))}
        </thead>
        <tbody>
          {t.getRowModel().rows.map((r) => (
            <tr key={r.id}>
              {r.getVisibleCells().map((c) => (
                <td key={c.id}>
                  {flexRender(c.column.columnDef.cell, c.getContext())}
                </td>
              ))}
              <td>
                <button onClick={() => select(r.original)}>View</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {!data.length && <p>No matching records.</p>}
      <footer>
        {data.length} records{" "}
        <button
          disabled={!t.getCanPreviousPage()}
          onClick={() => t.previousPage()}
        >
          Previous
        </button>
        <button disabled={!t.getCanNextPage()} onClick={() => t.nextPage()}>
          Next
        </button>
      </footer>
    </section>
  );
}
function App() {
  useEffect(() => {
    const check = () =>
      invoke("backup", { action: "automatic", name: "" }).catch((e) =>
        notify(String(e)),
      );
    const timer = setInterval(check, 3600000);
    const initial = setTimeout(check, 5000);
    return () => {
      clearInterval(timer);
      clearTimeout(initial);
    };
  }, []);
  const page =
      decodeURIComponent(useLocation().pathname.slice(1)) || "Dashboard",
    go = useNavigate();
  const [rows, update] = useState<Row[] | null>(null),
    [message, notify] = useState(""),
    [small, collapse] = useState(false),
    [query, search] = useState("");
  const [theme, change] = useState(localStorage.theme || "System");
  const [draft, setDraft] = useState<Row>(),
    [lines, seed] = useState<Row[]>([]),
    [view, select] = useState<Row>();
  const edit = (r: Row, items: Row[] = []) => {
    seed(items);
    select(undefined);
    setDraft(r);
  };
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.theme = theme;
  }, [theme]);
  useEffect(() => {
    select(undefined);
    search("");
    setDraft(undefined);
  }, [page]);
  async function commit(batch: Row[]) {
    update(await invoke<Row[]>("save", { batch }));
    notify("Saved locally");
  }
  useEffect(() => {
    invoke<Row[]>("list")
      .then(async (data) => {
        if (!data.length) await commit([settings(), machine()]);
        else update(data);
      })
      .catch((e) => notify(String(e)));
  }, []);
  useEffect(() => {
    if (message === "Saved locally") {
      const t = setTimeout(() => notify(""), 2500);
      return () => clearTimeout(t);
    }
  }, [message]);
  if (!rows)
    return (
      <section>
        {message || "Opening local records…"}
        {message && <button onClick={() => location.reload()}>Retry</button>}
      </section>
    );
  const l = ledger(rows),
    cfg = l.find("business");
  const matches = (r: Row) =>
    Object.values(r).join(" ").toLowerCase().includes(query.toLowerCase());
  const regular = ![
    "Dashboard",
    "Cash flow",
    "Reports",
    "Migration",
    "Recovery",
    "Calculator",
  ].includes(page);
  const data = l
    .all(page)
    .filter(matches)
    .map((r) => ({ ...r, summary: summary(r, rows) }));
  const run = async (fn: () => Promise<void>) => {
    try {
      await fn();
      select(undefined);
    } catch (e) {
      notify(String(e));
    }
  };
  const quote = view && ["Orders", "Quotes"].includes(view.kind);
  return (
    <div className={"shell " + (small ? "small" : "")}>
      <aside inert={Boolean(view || draft)}>
        <div className="brand">
          <img className="dark" src="/dark.png" />
          <img className="light" src="/light.png" />
          <div>
            COREFORM<small>STUDIO</small>
          </div>
        </div>
        {Object.entries(groups).map(([group, items]) => (
          <nav key={group}>
            <small>{group}</small>
            {items.map((k) => (
              <NavLink
                key={k}
                className={page === k ? "chosen" : ""}
                to={"/" + k}
              >
                {k}
              </NavLink>
            ))}
          </nav>
        ))}
      </aside>
      <main>
        <header className="top" inert={Boolean(view || draft)}>
          <button aria-label="Toggle sidebar" onClick={() => collapse(!small)}>
            <PanelLeft />
          </button>
          <h1>{page}</h1>
          <span className="online">
            <Database /> Local · {today()}
          </span>
          <SunMoon />
          <select
            aria-label="Theme"
            value={theme}
            onChange={(e) => change(e.target.value)}
          >
            {["System", "Dark", "Light"].map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
          {regular && !["Estimates", "Imports"].includes(page) && (
            <button
              className="primary"
              onClick={() => edit(page === "Settings" ? cfg : fresh(page))}
            >
              <Plus />
              {page === "Settings" ? "Configure" : "New"}
            </button>
          )}
        </header>
        <div className="body">
          <div className="printOnly">COREFORM STUDIO · {cfg.tagline}</div>
          {message && (
            <button className="toast" role="status" onClick={() => notify("")}>
              {message} ×
            </button>
          )}
          <div inert={Boolean(view || draft)} className="workspace">
            {regular ? (
              <>
                <div className="toolbar">
                  <Search />
                  <input
                    aria-label="Search"
                    placeholder={"Search " + page.toLowerCase()}
                    value={query}
                    onChange={(e) => search(e.target.value)}
                  />
                  {page === "Settings" && (
                    <>
                      <button onClick={() => go("/Presets")}>
                        Pricing presets
                      </button>
                      <button onClick={() => go("/Imports")}>
                        Import history
                      </button>
                    </>
                  )}
                </div>
                {page === "Printers" && (
                  <p>
                    Confirm machine cost and useful life before logging jobs.
                    Updated rates apply to future jobs.
                  </p>
                )}
                {page === "Expenses" && (
                  <p>
                    Use paid date for cash flow. Record financing payments in
                    Installments only.
                  </p>
                )}
                {page === "Spools" && (
                  <p>
                    Each purchase is a separate spool. Link its expense for cash
                    reporting.
                  </p>
                )}
                <Grid
                  key={page + query}
                  data={data}
                  select={(a) => select(l.find(a.id))}
                />
              </>
            ) : page === "Calculator" ? (
              <Calculator {...{ rows, commit, edit }} />
            ) : page === "Recovery" ? (
              <Recovery update={update} />
            ) : page === "Migration" ? (
              <Migration {...{ rows, commit }} />
            ) : (
              <Reports key={page} {...{ page, rows }} />
            )}
          </div>
          {draft && (
            <Editor
              record={draft}
              rows={rows}
              close={() => setDraft(undefined)}
              seed={lines}
              commit={commit}
            />
          )}
          {view && (
            <dialog open>
              <header>
                <h2>{view.id}</h2>
                <button onClick={() => select(undefined)}>Close</button>
              </header>
              {quote ? <Paper r={view} rows={rows} /> : null}
              <div className="internal">
                {Object.entries(describe(view)).map(([k, v]) => (
                  <div className="pair" key={k}>
                    {k}
                    <span>{String(v)}</span>
                  </div>
                ))}
                <h3>{summary(view, rows)}</h3>
                {["Products", "Orders", "Jobs", "Expenses", "Service"].includes(
                  view.kind,
                ) && <Attachments key={view.id} owner={view.id} />}
                {rows
                  .filter(
                    (r) =>
                      [
                        r.sale,
                        r.customer,
                        r.job,
                        r.account,
                        r.printer,
                        r.spool,
                        r.quote,
                      ].includes(view.id) && r.kind !== "Lines",
                  )
                  .map((r) => (
                    <button key={r.id} onClick={() => select(r)}>
                      {r.kind} · {r.id} · {summary(r, rows)}
                    </button>
                  ))}
              </div>
              <footer>
                {!locked.includes(view.kind) &&
                  view.status !== "Converted" &&
                  view.kind !== "Lines" && (
                    <button onClick={() => edit(view)}>Edit</button>
                  )}
                {quote && (
                  <button onClick={() => window.print()}>Print / PDF</button>
                )}
                {view.kind === "Quotes" && view.status === "Accepted" && (
                  <button
                    className="primary"
                    onClick={() => run(() => commit(convert(view, rows)))}
                  >
                    Convert to order
                  </button>
                )}
                {view.kind === "Orders" && (
                  <button
                    onClick={() =>
                      edit({
                        ...fresh("Payments"),
                        sale: view.id,
                        amount: Math.max(0, l.balance(view)),
                      })
                    }
                  >
                    Record payment
                  </button>
                )}
                {view.kind === "Financing" &&
                  !l.all("Installments").some((r) => r.account === view.id) && (
                    <button onClick={() => run(() => commit(schedule(view)))}>
                      Generate schedule
                    </button>
                  )}
                {view.kind === "Usage" && !l.reversed.has(view.id) && (
                  <button
                    onClick={() => {
                      if (
                        confirm(
                          "Return this usage to stock and reverse its job cost?",
                        )
                      )
                        void run(() =>
                          commit([
                            {
                              ...fresh("Adjustments"),
                              spool: view.spool,
                              weight: view.weight,
                              reverses: view.id,
                              reason: "Reverse " + view.id,
                            },
                          ]),
                        );
                    }}
                  >
                    Reverse usage
                  </button>
                )}
                {view.kind === "Jobs" && view.status === "Failed" && (
                  <button
                    onClick={() =>
                      edit({
                        ...fresh("Jobs"),
                        name: view.name,
                        sale: view.sale,
                        printer: view.printer,
                        retry: view.id,
                      })
                    }
                  >
                    Retry job
                  </button>
                )}
                {view.kind === "Jobs" &&
                  view.status === "Completed" &&
                  view.sale &&
                  ["Printing", "Queued"].includes(
                    l.find(view.sale)?.status,
                  ) && (
                    <button
                      onClick={() =>
                        edit({
                          ...l.find(view.sale),
                          status: "Quality Inspection",
                        })
                      }
                    >
                      Review order
                    </button>
                  )}
                {view.kind === "Jobs" && (
                  <button
                    onClick={() => edit({ ...fresh("Usage"), job: view.id })}
                  >
                    Log usage
                  </button>
                )}
              </footer>
            </dialog>
          )}
        </div>
      </main>
    </div>
  );
}
createRoot(document.getElementById("root")!).render(
  <HashRouter>
    <App />
  </HashRouter>,
);
