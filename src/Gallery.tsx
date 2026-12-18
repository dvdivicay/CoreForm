import { useState, useEffect, useRef } from "react";
import { invoke } from "@tauri-apps/api/core";
import {
  Box,
  Layers,
  ArrowUpRight,
  LayoutGrid,
  List,
  Printer,
} from "lucide-react";
import { type Row, ledger, money, num, today, sum } from "./domain";
import { StateTag, Timeline, Meter, Spool, filamentColor } from "./ui";
import { Grid } from "./Grid";
import { summary } from "./Reports";
export function Photo({ id }: { id?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [revision, refresh] = useState(0);
  useEffect(() => {
    const update = (e: Event) => {
      if ((e as CustomEvent<string>).detail === id) refresh((n) => n + 1);
    };
    window.addEventListener("file-added", update);
    return () => window.removeEventListener("file-added", update);
  }, [id]);
  const [image, show] = useState("");
  useEffect(() => {
    show("");
    if (!id) return;
    let active = true;
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      observer.disconnect();
      invoke<string[]>("files", { owner: id, name: "" })
        .then(async (names) => {
          const name = names.find((n) => /\.(jpeg|jpg|png|webp)$/i.test(n));
          if (!name || !active) return;
          const data = await invoke<string>("files", { owner: id, name });
          if (active)
            show(
              "data:image/" +
                name.split(".").pop()!.toLowerCase().replace("jpg", "jpeg") +
                ";base64," +
                data,
            );
        })
        .catch(() => {
          if (active) show("");
        });
    });
    observer.observe(ref.current!);
    return () => {
      active = false;
      observer.disconnect();
    };
  }, [id, revision]);
  return (
    <div ref={ref} className="photo">
      {image ? (
        <img
          src={image}
          alt="Product attachment"
          loading="lazy"
          onError={() => show("")}
        />
      ) : (
        <>
          <Box />
          <small>No photo</small>
        </>
      )}
    </div>
  );
}
const filters: Record<string, string> = {
  Products: "category",
  Orders: "status",
  Jobs: "status",
  Spools: "material",
  Printers: "status",
};
export function Gallery({
  page,
  rows,
  data,
  select,
}: {
  page: string;
  rows: Row[];
  data: Row[];
  select: (r: Row) => void;
}) {
  const [mode, set] = useState(localStorage["view." + page] || "Cards");
  const [filter, choose] = useState(""),
    [count, more] = useState(12);
  const l = ledger(rows),
    key = filters[page];
  const options = [
    ...new Set(l.all(page).map((r) => String(r[key] || ""))),
  ].filter(Boolean);
  const visible = data.filter((r) => !filter || filter === r[key]);
  if (page === "Jobs") {
    const rank = (s: string) =>
      ["Printing", "Paused", "Queued", "Scheduled"].indexOf(s);
    visible.sort(
      (a, b) =>
        (rank(a.status) < 0 ? 5 : rank(a.status)) -
          (rank(b.status) < 0 ? 5 : rank(b.status)) ||
        String(a.scheduled || "").localeCompare(String(b.scheduled || "")),
    );
  }
  const display = (r: Row) => {
    if (page === "Spools") {
      const left = l.stock(r),
        shade = filamentColor(r.color as string);
      return (
        <>
          <div className="picture">
            <Spool color={String(r.color || "unknown")} />
          </div>
          <h2>{r.name}</h2>
          <div className="line">
            <span className="thread">
              <i style={{ background: shade }} />
              {r.color || "Unspecified"}
            </span>
            <span>
              <Layers />
              {r.material}
            </span>
          </div>
          <StateTag
            text={
              !left
                ? "Empty"
                : left <= num(r, "threshold")
                  ? "Low stock"
                  : "In stock"
            }
          />
          <Meter value={left} max={r.weight} label="Spool remaining" />
          <div className="line">
            <b>
              {left / 1000} / {r.weight / 1000} g
            </b>
            {money(l.cost(r, left))}
          </div>
        </>
      );
    }
    if (page === "Printers") {
      const jobs = l.all("Jobs").filter((j) => j.printer === r.id);
      return (
        <>
          <div className="picture">
            <img src="/fabricator.webp" alt="" />
          </div>
          <h2>{r.name}</h2>
          <StateTag text={r.status} />
          <div className="line">
            {summary(r, rows)}
            <span>
              {jobs.filter((j) => j.status === "Printing").length} printing
            </span>
          </div>
        </>
      );
    }
    if (page === "Products")
      return (
        <>
          <Photo id={r.id} />
          <small>{r.category || "Uncategorized"}</small>
          <h2>{r.name}</h2>
          <div className="line">
            <StateTag text={r.status} />
            <strong>
              {r.amount == null ? "Price unset" : money(num(r, "amount"))}
            </strong>
          </div>
          <small>
            Cost {r.estimated == null ? "—" : money(num(r, "estimated"))} ·{" "}
            {num(r, "hours")} h
          </small>
          <div className="line">
            <span>
              {r.material} {r.color}
            </span>
            <b>{num(r, "grams")} g</b>
          </div>
        </>
      );
    const order = page === "Orders",
      o = order ? r : l.find(r.sale),
      product = o && l.linked(o).find((a) => a.product)?.product;
    const used = l
      .all("Usage")
      .filter((a) => a.job === r.id && !l.reversed.has(a.id));
    return (
      <>
        <div className="titleBlock">
          <Photo id={product || o?.id} />
          <div>
            <small>
              {order ? l.find(r.customer)?.name : l.find(r.printer)?.name}
            </small>
            <h2>{r.name}</h2>
          </div>
        </div>
        <Timeline record={r} />
        {order ? (
          <>
            <div className="line">
              <span>{l.payment(r)}</span>
              <b>{money(l.value(r))}</b>
            </div>
            <Meter
              label="Net payment"
              value={l.collected(r)}
              max={l.value(r)}
            />
            <div className="line">
              <small>Paid {money(l.collected(r))}</small>
              <time
                className={
                  r.due &&
                  r.due < today() &&
                  !["Cancelled", "Completed", "Delivered"].includes(r.status)
                    ? "loss"
                    : ""
                }
              >
                {r.due ? "Due " + r.due : "No deadline"}
              </time>
            </div>
          </>
        ) : (
          <>
            <div className="line">
              <span>
                <Printer />
                {num(r, "hours")} h {num(r, "minutes")} min
              </span>
              <b>{money(l.jobCost(r))}</b>
            </div>
            <div className="line">
              <span>{sum(used, (a) => a.weight) / 1000} g used</span>
              <small>{r.scheduled || r.failure || r.sale}</small>
            </div>
          </>
        )}
      </>
    );
  };
  return (
    <>
      <div className="toolbar galleryTools">
        <select
          aria-label={"Filter by " + key}
          value={filter}
          onChange={(e) => {
            choose(e.target.value);
            more(12);
          }}
        >
          <option value="">
            All{" "}
            {key === "category"
              ? "categories"
              : key === "material"
                ? "materials"
                : "statuses"}
          </option>
          {options.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <small>
          {visible.length} shown
          {page === "Spools"
            ? " · " +
              sum(visible, l.stock) / 1000 +
              " g · " +
              money(sum(visible, (r) => l.cost(r, l.stock(r))))
            : page === "Jobs"
              ? " · Active jobs first"
              : ""}
        </small>
        <div className="switch">
          {["Cards", "Table"].map((k) => (
            <button
              key={k}
              aria-pressed={mode === k}
              onClick={() => {
                set(k);
                localStorage["view." + page] = k;
              }}
            >
              {k === "Cards" ? <LayoutGrid /> : <List />}
              {k}
            </button>
          ))}
        </div>
      </div>
      {mode === "Table" ? (
        <Grid
          key={filter + visible.length}
          data={visible.map((r) => ({ ...r, summary: summary(r, rows) }))}
          select={(r) => select(l.find(r.id))}
        />
      ) : (
        <>
          {!visible.length ? (
            <section className="blank">
              <Box />
              {data.length || l.all(page).length
                ? "No matches. Try a different filter."
                : "No records yet. Choose New to get started."}
            </section>
          ) : (
            <div className="gallery">
              {visible.slice(0, count).map((r) => (
                <article key={r.id} className="tile">
                  <div className="line">
                    <code>{r.id}</code>
                    <button
                      aria-label={"View " + r.name}
                      onClick={() => select(r)}
                    >
                      <ArrowUpRight />
                    </button>
                  </div>
                  {display(r)}
                </article>
              ))}
            </div>
          )}
          {count < visible.length && (
            <button onClick={() => more(count + 12)}>Show more</button>
          )}
        </>
      )}
    </>
  );
}
