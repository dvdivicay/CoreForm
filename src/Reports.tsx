import { useState } from "react";
import { Pulse, Trend } from "./Pulse";
import { type Row, ledger, money, num, sum, today } from "./domain";
import { tokens, key, scale } from "./schema";
export function summary(r: Row, rows: Row[]) {
  const l = ledger(rows);
  switch (r.kind) {
    case "Orders":
      return [
        money(l.value(r)),
        l.payment(r),
        "Balance " + money(l.balance(r)),
        "Cost " + money(l.production(r)),
        "Projected " +
          money(l.value(r) - sum(l.linked(r), (i) => num(i, "estimated"))),
        "Profit to date " + money(l.value(r) - l.production(r)),
      ].join(" · ");
    case "Quotes":
      return money(l.value(r));
    case "Customers": {
      const a = l.all("Orders").filter((o) => o.customer === r.id);
      return (
        a.length +
        " orders · Paid " +
        money(sum(a, l.collected)) +
        " · Due " +
        money(sum(a.filter(l.recognized), (o) => Math.max(0, l.balance(o))))
      );
    }
    case "Spools":
      return (
        l.stock(r) / 1000 +
        " g · " +
        money(l.cost(r, l.stock(r))) +
        (l.stock(r) <= num(r, "threshold") ? " · Low stock" : "")
      );
    case "Usage":
      return (
        (l.reversed.has(r.id) ? "Reversed · " : "") +
        r.weight / 1000 +
        " g · " +
        money(r.amount)
      );
    case "Jobs":
      return money(l.jobCost(r));
    case "Financing":
      return money(l.financing(r)) + " outstanding";
    case "Installments":
      return (
        money(r.amount) +
        " · " +
        (r.paid ? "Paid" : r.due < today() ? "Overdue" : "Upcoming")
      );
    case "Printers":
      return (
        sum(
          l.all("Jobs").filter((j) => j.printer === r.id),
          (j) => num(j, "hours") + num(j, "minutes") / 60,
        ).toFixed(1) + " h"
      );
    case "Adjustments":
      return r.weight / 1000 + " g";
    default:
      return r.amount != null ? money(r.amount) : r.notes || "";
  }
}
export function describe(r: Row) {
  return Object.fromEntries([
    ["ID", r.id],
    ["Date", r.date],
    ...tokens(r.kind).map((t) => [
      key(t),
      scale(t) > 1 ? num(r, key(t)) / scale(t) : (r[key(t)] ?? ""),
    ]),
    ["Notes", r.notes || ""],
  ]);
}
export async function download(
  data: Record<string, string | number>[],
  excel: boolean,
) {
  let blob;
  if (excel) {
    const { Workbook } = await import("exceljs");
    const book = new Workbook(),
      sheet = book.addWorksheet("CoreForm");
    sheet.addRow(Object.keys(data[0]));
    data.forEach((r) => sheet.addRow(Object.values(r)));
    sheet.columns.forEach((c) => (c.width = 23));
    blob = new Blob([await book.xlsx.writeBuffer()]);
  } else {
    const escape = (v: unknown) =>
      '"' +
      String(v)
        .replace(/^([=+@\-\t\r])/, "'$1")
        .replaceAll('"', '""') +
      '"';
    blob = new Blob(
      [
        "\uFEFF" +
          [Object.keys(data[0]), ...data.map(Object.values)]
            .map((r) => r.map(escape).join(","))
            .join("\r\n"),
      ],
      { type: "text/csv" },
    );
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "CoreForm-" + today() + (excel ? ".xlsx" : ".csv");
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
export function Paper({ r, rows }: { r: Row; rows: Row[] }) {
  const l = ledger(rows),
    s = l.find("business");
  return (
    <article>
      <h2>
        {s.name} / {r.kind} · {r.id}
      </h2>
      <p>
        {s.tagline} · {s.phone} {s.address}
      </p>
      <h3>
        {r.name} · {l.find(r.customer)?.name}
      </h3>
      <p>
        {r.date} · Due / valid until {r.due}
      </p>
      {l.linked(r).map((i) => (
        <div className="pair" key={i.id}>
          <span>
            {i.name} × {i.quantity} @ {money(i.amount)}
          </span>
          {money(i.quantity * i.amount)}
        </div>
      ))}
      {["cad", "finishing", "delivery", "discount"].map((k) => (
        <div className="pair" key={k}>
          {k}
          <span>{money(num(r, k))}</span>
        </div>
      ))}
      <h2>Total {money(l.value(r))}</h2>
      <p>{r.terms}</p>
      <p>For reference only · Not a tax invoice or official receipt</p>
    </article>
  );
}
export function Reports({
  period,
  rows,
  page,
  priority,
  ask,
}: {
  rows: Row[];
  page: string;
  period?: { from: string; to: string };
  priority: string;
  ask: (q: string) => void;
}) {
  const l = ledger(rows),
    now = today(),
    cfg = l.find("business");
  const [from, start] = useState(period?.from || now.slice(0, 7) + "-01"),
    [to, end] = useState(period?.to || now),
    [type, choose] = useState(page === "Cash flow" ? "Cash flow" : "Sales");
  const within = (d: string) => d >= from && d <= to;
  const m = l.metrics(from, to),
    orders = l.all("Orders"),
    earned = orders.filter((o) => l.recognized(o) && within(o.earned)),
    stock = l.all("Spools");
  const jobs = l.all("Jobs").filter((j) => within(j.date)),
    success = jobs.filter((j) => j.status === "Completed").length,
    failed = jobs.filter((j) => j.status === "Failed").length;
  const hours = sum(jobs, (j) => num(j, "hours") + num(j, "minutes") / 60);
  const active = orders.filter(
    (o) => !["Completed", "Delivered", "Cancelled"].includes(o.status),
  );
  const current = l.metrics("", now);
  const debt = l
    .all("Installments")
    .filter((i) => !i.paid)
    .sort((a, b) => a.due.localeCompare(b.due));
  const days = 1 + (Date.parse(to) - Date.parse(from)) / 86400000;
  const reports: Record<string, Row[]> = {
    Sales: earned,
    "Cash flow": l.flows.filter((r) => within(r.date)),
    Failures: jobs.filter((j) => j.status === "Failed"),
    "Customer balances (current)": l.all("Customers"),
    "Stock (current)": stock,
    "Printer hours (all time)": l.all("Printers"),
  };
  for (const k of [
    "Payments",
    "Orders",
    "Expenses",
    "Usage",
    "Jobs",
    "Service",
    "Installments",
  ])
    reports[k] = l
      .all(k)
      .filter((r) => within(k === "Installments" ? r.due : r.date));
  reports["Product profitability"] = [];
  const productRows = (
    type === "Product profitability" ? l.all("Products") : []
  ).map((p) => {
    let revenue = 0,
      profit = 0,
      units = 0;
    for (const o of earned) {
      const lines = l.linked(o),
        base = sum(lines, (i) => i.amount * i.quantity);
      for (const item of lines.filter((i) => i.product === p.id)) {
        const share = base ? (item.amount * item.quantity) / base : 0;
        revenue += Math.round(share * l.value(o));
        profit += Math.round(share * (l.value(o) - l.production(o)));
        units += item.quantity;
      }
    }
    return {
      Product: p.name,
      SKU: p.sku || p.id,
      Units: units,
      Revenue: money(revenue),
      AllocatedProfit: money(profit),
    };
  });
  const data: Record<string, string | number>[] =
    type === "Product profitability"
      ? productRows
      : (page === "Dashboard" ? [] : reports[type]).map((r) => ({
          ID: r.id,
          Date: r.date,
          Module: r.kind,
          Name: r.name || r.sale || r.customer || r.account || r.spool || "",
          Status: r.status || r.type || "",
          Summary: summary(r, rows),
          Profit:
            r.kind === "Orders" && l.recognized(r)
              ? money(l.value(r) - l.production(r))
              : "",
        }));
  const cards = (items: Record<string, string | number>) => (
    <div className="cards">
      {Object.entries(items).map(([k, v]) => (
        <section key={k}>
          <small>{k}</small>
          <strong>{v}</strong>
        </section>
      ))}
    </div>
  );
  const [err, show] = useState("");
  return (
    <>
      <div className="toolbar period">
        <h2>{page === "Dashboard" ? "Studio overview" : "Reporting period"}</h2>
        <input
          aria-label="Start"
          type="date"
          value={from}
          onChange={(e) => e.target.value && start(e.target.value)}
        />
        <input
          aria-label="End"
          type="date"
          value={to}
          onChange={(e) => e.target.value && end(e.target.value)}
        />
        {["Day", "Week", "Month", "Year"].map((k) => (
          <button
            aria-pressed={
              to === now &&
              from ===
                (k === "Month"
                  ? now.slice(0, 7) + "-01"
                  : k === "Year"
                    ? now.slice(0, 4) + "-01-01"
                    : k === "Day"
                      ? now
                      : new Date(
                          Date.parse(now) -
                            ((new Date(now).getUTCDay() + 6) % 7) * 86400000,
                        )
                          .toISOString()
                          .slice(0, 10))
            }
            key={k}
            onClick={() => {
              end(now);
              const d = new Date(now);
              if (k === "Week")
                d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
              start(
                k === "Month"
                  ? now.slice(0, 7) + "-01"
                  : k === "Year"
                    ? now.slice(0, 4) + "-01-01"
                    : d.toISOString().slice(0, 10),
              );
            }}
          >
            {k}
          </button>
        ))}
      </div>
      {from > to ? (
        <p role="alert">Invalid range</p>
      ) : (
        <>
          {page === "Dashboard" ? (
            <>
              <Pulse {...{ rows, from, to, ask, priority }} />
              <details className="advanced">
                <summary>All metrics & activity</summary>
                <h3>Production · selected period</h3>
                {cards({
                  Successful: success,
                  Failed: failed,
                  "Success rate":
                    success + failed
                      ? ((100 * success) / (success + failed)).toFixed(1) + "%"
                      : "—",
                  Hours: hours.toFixed(1),
                  "Utilization (24 h)": l.all("Printers").length
                    ? (
                        (100 * hours) /
                        (24 * days * l.all("Printers").length)
                      ).toFixed(2) + "%"
                    : "—",
                  "Consumed (g)":
                    sum(
                      reports.Usage.filter((r) => !l.reversed.has(r.id)),
                      (r) => r.weight,
                    ) / 1000,
                })}
                <h3>Order status · all orders</h3>
                {cards(
                  Object.fromEntries(
                    Array.from(new Set(orders.map((o) => o.status))).map(
                      (k) => [k, orders.filter((o) => o.status === k).length],
                    ),
                  ),
                )}
                <h3>Current position · {now}</h3>
                {cards({
                  "Working capital": money(
                    current.cash - num(cfg, "protected"),
                  ),
                  Reserve: money(num(cfg, "protected")),
                  Advances: money(
                    sum(orders, (o) =>
                      Math.max(
                        0,
                        l.collected(o) - (l.recognized(o) ? l.value(o) : 0),
                      ),
                    ),
                  ),
                  Receivable: money(
                    sum(orders.filter(l.recognized), (o) =>
                      Math.max(0, l.balance(o)),
                    ),
                  ),
                  Orders: orders.length,
                  Completed: orders.filter(l.recognized).length,
                  Pending: active.length,
                  Overdue: active.filter((o) => o.due && o.due < now).length,
                  "Awaiting payment": orders.filter(
                    (o) => o.status !== "Cancelled" && l.balance(o) > 0,
                  ).length,
                  "Filament (g)": sum(stock, l.stock) / 1000,
                  "Stock value": money(
                    sum(stock, (r) => l.cost(r, l.stock(r))),
                  ),
                  "Low stock": stock.filter(
                    (r) => l.stock(r) <= num(r, "threshold"),
                  ).length,
                  Empty: stock.filter((r) => !l.stock(r)).length,
                  Financing: money(sum(l.all("Financing"), l.financing)),
                  "Installments overdue": debt.filter((i) => i.due < now)
                    .length,
                  "Due this month": debt.filter((i) =>
                    i.due.startsWith(now.slice(0, 7)),
                  ).length,
                  "Average progress": l.all("Milestones").length
                    ? Math.round(
                        sum(l.all("Milestones"), (i) => num(i, "progress")) /
                          l.all("Milestones").length,
                      ) + "%"
                    : "—",
                  "Next due": debt[0]?.due || "—",
                  "Installments paid":
                    l.all("Installments").length - debt.length,
                  "Milestones done":
                    l.all("Milestones").filter((r) => r.status === "Completed")
                      .length +
                    " / " +
                    l.all("Milestones").length,
                  "Monthly target": cfg.target
                    ? Math.round(
                        (100 * l.metrics(now.slice(0, 7) + "-01", now).sales) /
                          num(cfg, "target"),
                      ) + "%"
                    : "Unset",
                })}
                <section>
                  <h3>Upcoming deadlines and service</h3>
                  {l
                    .all("Printers")
                    .filter((p) => p.interval)
                    .map((p) => {
                      const meter = sum(
                        l.all("Jobs").filter((j) => j.printer === p.id),
                        (j) => num(j, "hours") + num(j, "minutes") / 60,
                      );
                      const last = Math.max(
                        0,
                        ...l
                          .all("Service")
                          .filter((s) => s.printer === p.id)
                          .map((s) => num(s, "meter")),
                      );
                      const left = last + num(p, "interval") - meter;
                      return (
                        <div className="pair" key={p.id}>
                          {p.name}
                          <span>
                            {left <= 0
                              ? "Service due"
                              : left.toFixed(1) + " h until service"}
                          </span>
                        </div>
                      );
                    })}
                  {[...active, ...l.all("Service"), ...debt]
                    .filter((r) => r.due)
                    .sort((a, b) => a.due.localeCompare(b.due))
                    .slice(0, 6)
                    .map((r) => (
                      <div className="pair" key={r.id}>
                        {r.name || r.id}
                        <span>
                          {r.due} {r.due < now ? " · Overdue" : ""}
                        </span>
                      </div>
                    ))}
                </section>
                <div className="grid grid-cols-2 gap-4">
                  {[orders, l.flows].map((a, i) => (
                    <section key={i}>
                      <h3>Recent {i ? "transactions" : "orders"}</h3>
                      {a.slice(0, 5).map((r) => (
                        <div key={r.id} className="pair">
                          {r.name || r.id}
                          <span>{i ? money(r.amount) : r.status}</span>
                        </div>
                      ))}
                    </section>
                  ))}
                </div>
              </details>
            </>
          ) : (
            <>
              <h3>
                {from} — {to} · PHP
              </h3>
              {cards({
                "Earned revenue": money(m.sales),
                "Net collections": money(m.collections),
                "Gross profit": money(m.gross),
                "Operating costs": money(m.expenses),
                "Net operating profit": money(m.profit),
                "Opening cash": money(m.opening),
                "Closing cash": money(m.cash),
              })}
              <section>
                <h2>
                  {page === "Cash flow"
                    ? "Cash movements"
                    : "Revenue and profit"}
                </h2>
                <Trend rows={rows} to={to} flow={page === "Cash flow"} />
              </section>
              <div className="toolbar">
                <select value={type} onChange={(e) => choose(e.target.value)}>
                  {Object.keys(reports).map((k) => (
                    <option key={k}>{k}</option>
                  ))}
                </select>
                {["CSV", "Excel"].map((k) => (
                  <button
                    key={k}
                    disabled={!data.length}
                    onClick={() =>
                      download(data, k === "Excel").catch((e) =>
                        show(String(e)),
                      )
                    }
                  >
                    {k}
                  </button>
                ))}
                <button onClick={() => window.print()}>Print / PDF</button>
              </div>
              <h3>
                {type} · {data.length} records
              </h3>
              {err}
              <table>
                <thead>
                  <tr>
                    {Object.keys(data[0] || {}).map((k) => (
                      <th key={k}>{k}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {data.map((r) => (
                    <tr key={r.ID || r.SKU}>
                      {Object.entries(r).map(([k, v]) => (
                        <td key={k}>{v}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          )}
        </>
      )}
    </>
  );
}
