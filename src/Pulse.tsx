import { useState } from "react";
import {
  AreaChart,
  Area,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  Bar,
  BarChart,
} from "recharts";
import {
  ArrowUpRight,
  Wallet,
  ChartNoAxesCombined,
  ShoppingBag,
  Coins,
  Boxes,
  Printer,
  ArrowDownLeft,
  ArrowUpRight as Out,
  TriangleAlert,
  Sparkles,
} from "lucide-react";
import { Link } from "react-router-dom";
import { ledger, type Row, sum, money, num, today } from "./domain";
import { Meter, Spool, StateTag } from "./ui";
export function Pulse({
  rows,
  from,
  to,
  priority,
  ask,
}: {
  rows: Row[];
  from: string;
  to: string;
  priority: string;
  ask: (q: string) => void;
}) {
  const l = ledger(rows),
    m = l.metrics(from, to),
    now = today();
  const jobs = l.all("Jobs"),
    printers = l.all("Printers"),
    spools = l.all("Spools");
  const printing = jobs.filter((j) => j.status === "Printing"),
    queue = jobs.filter((j) => ["Queued", "Scheduled"].includes(j.status));
  const low = spools.filter((r) => l.stock(r) <= num(r, "threshold"));
  const hours = sum(
    jobs.filter((j) => j.date >= from && j.date <= to),
    (j) => num(j, "hours") + num(j, "minutes") / 60,
  );
  const capacity =
    24 * printers.length * (1 + (Date.parse(to) - Date.parse(from)) / 86400000);
  const orders = l
    .all("Orders")
    .filter((o) => !["Completed", "Delivered", "Cancelled"].includes(o.status));
  const due = orders
    .filter((o) => o.due)
    .sort((a, b) => a.due.localeCompare(b.due));
  const overdue = due.filter((r) => r.due < now);
  const [series, set] = useState("Performance");
  const flows = l.flows.filter((r) => r.date >= from && r.date <= to);
  const incoming = sum(flows, (r) => Math.max(0, r.amount)),
    outgoing = incoming + m.opening - m.cash;
  const kpis = [
    { label: "Earned revenue", value: m.sales, icon: ChartNoAxesCombined },
    { label: "Net operating profit", value: m.profit, icon: Coins },
    { label: "Net collections", value: m.collections, icon: ArrowDownLeft },
    { label: "Closing cash", value: m.cash, icon: Wallet },
  ];
  return (
    <div className="pulse">
      <div className="kpis">
        {kpis.map(({ label, value, icon: Icon }) => (
          <section key={label}>
            <div>
              <Icon />
              {label}
            </div>
            <strong className={value < 0 ? "loss" : ""}>{money(value)}</strong>
          </section>
        ))}
      </div>
      <div className="split">
        <section className="floor scene">
          <div className="panelHeading">
            <span>
              <Printer />
              Production floor
            </span>
            <Link to="/Jobs" aria-label="View print jobs">
              <ArrowUpRight />
            </Link>
          </div>
          <img className="printer" src="/fabricator.webp" alt="" />
          <div className="floorData">
            <div className="machineLabel">
              {printers.length === 1
                ? printers[0].name
                : printers.length + " printers"}
            </div>
            <StateTag
              text={
                printers.length === 1
                  ? printers[0].status || "Unspecified"
                  : printing.length + " printing"
              }
            />
            <div className="counts">
              {[
                [printing.length, "Printing"],
                [queue.length, "Queued"],
                [orders.length, "Open orders"],
              ].map(([v, k]) => (
                <div key={k}>
                  <b>{v}</b>
                  <small>{k}</small>
                </div>
              ))}
            </div>
            <div className="line">
              <small>Utilization · logged hours</small>
              <b>
                {capacity ? ((100 * hours) / capacity).toFixed(1) + "%" : "—"}
              </b>
            </div>
            <Meter label="Printer utilization" value={hours} max={capacity} />
          </div>
        </section>
        <section className="stock scene">
          <div className="panelHeading">
            <span>
              <Boxes />
              Filament stock
            </span>
            <Link to="/Spools" aria-label="View stock">
              <ArrowUpRight />
            </Link>
          </div>
          <Spool
            color={String(
              low[0]?.color ||
                spools[0]?.color ||
                (spools.length ? "unknown" : "Yellow"),
            )}
          />
          <div className="stockText">
            <small>Remaining now</small>
            <strong>
              {(sum(spools, l.stock) / 1000).toLocaleString("en-PH", {
                maximumFractionDigits: 3,
              })}{" "}
              g
            </strong>
            <small>
              {spools.length} spools ·{" "}
              {money(sum(spools, (r) => l.cost(r, l.stock(r))))}
            </small>
          </div>
          <div className="line stockFoot">
            <StateTag
              text={
                low.length
                  ? low.length + " low stock"
                  : spools.length
                    ? "In stock"
                    : "No spools yet"
              }
            />
            <Link to="/Spools">
              {spools.length ? "Manage stock" : "Add stock"} <ArrowUpRight />
            </Link>
          </div>
        </section>
      </div>
      <div className="split">
        <section className="trends">
          <div className="panelHeading">
            <span>
              <ChartNoAxesCombined />
              Financial trends
            </span>
            <select
              value={series}
              onChange={(e) => set(e.target.value)}
              aria-label="Chart"
            >
              <option>Performance</option>
              <option>Cash flow</option>
            </select>
          </div>
          <Trend rows={rows} to={to} flow={series === "Cash flow"} />
        </section>
        <section>
          <div className="panelHeading">
            <span>
              <ShoppingBag />
              Order deadlines
            </span>
            <Link to="/Orders" aria-label="View orders">
              <ArrowUpRight />
            </Link>
          </div>
          {!due.length ? (
            <div className="blank">
              <ShoppingBag />
              No open deadlines<Link to="/Orders">View orders</Link>
            </div>
          ) : (
            due.slice(0, 4).map((o) => (
              <div key={o.id} className="pair">
                <span>{o.name}</span>
                <time className={o.due < now ? "loss" : ""}>{o.due}</time>
              </div>
            ))
          )}
          <button
            className="insight"
            onClick={() =>
              ask(
                overdue.length
                  ? "Which orders are overdue?"
                  : low.length
                    ? "Which materials are low?"
                    : "Summarize this month",
              )
            }
          >
            {overdue.length ? <TriangleAlert /> : <Sparkles />}
            {overdue.length
              ? overdue.length + " overdue · Review priorities"
              : low.length
                ? "Review material shortages"
                : "Ask about this month"}
            <ArrowUpRight />
          </button>
        </section>
      </div>
      {priority && (
        <button className="aiNotice" onClick={() => ask("")}>
          <Sparkles />
          AI-selected priority · {priority}
        </button>
      )}
      <section className="cashstrip">
        <span>
          <ArrowDownLeft />
          Inflow <b>{money(incoming)}</b>
        </span>
        <span>
          <Out />
          Outflow <b>{money(outgoing)}</b>
        </span>
        <span>
          Opening cash <b>{money(m.opening)}</b>
        </span>
        <span>
          Gross profit <b>{money(m.gross)}</b>
        </span>
        <span>
          Operating costs <b>{money(m.expenses)}</b>
        </span>
      </section>
    </div>
  );
}
export function Trend({
  rows,
  to,
  flow,
}: {
  rows: Row[];
  to: string;
  flow: boolean;
}) {
  const l = ledger(rows);
  const data = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(to + "T00:00Z");
    d.setUTCDate(1);
    d.setUTCMonth(d.getUTCMonth() - 5 + i);
    const key = d.toISOString().slice(0, 7),
      end = key === to.slice(0, 7) ? to : key + "-31";
    const m = l.metrics(key + "-01", end),
      tx = l.flows.filter((x) => x.date.startsWith(key) && x.date <= end);
    return {
      month: d.toLocaleString("en", { month: "short", timeZone: "UTC" }),
      Revenue: m.sales / 100,
      Profit: m.profit / 100,
      Expenses: m.expenses / 100,
      Inflow: sum(tx, (x) => Math.max(0, x.amount)) / 100,
      Outflow: sum(tx, (x) => Math.max(0, -x.amount)) / 100,
    };
  });
  const [hidden, toggle] = useState<string[]>([]);
  const keys = flow ? ["Inflow", "Outflow"] : ["Revenue", "Profit", "Expenses"];
  const colors = ["var(--chart)", "var(--text)", "#939498"];
  const axes = (
    <>
      <CartesianGrid
        vertical={false}
        strokeDasharray="3 6"
        stroke="var(--line)"
      />
      <XAxis
        tick={{ fill: "var(--muted)" }}
        dataKey="month"
        tickLine={false}
        axisLine={false}
      />
      <YAxis
        tick={{ fill: "var(--muted)" }}
        width={55}
        axisLine={false}
        tickLine={false}
        tickFormatter={(n) =>
          Intl.NumberFormat("en", { notation: "compact" }).format(n)
        }
      />
      <Tooltip
        formatter={(v) => money(Math.round(Number(v) * 100))}
        contentStyle={{
          background: "var(--panel)",
          border: "1px solid var(--line)",
          borderRadius: 10,
        }}
        cursor={{ stroke: "var(--muted)", fill: "var(--line)" }}
      />
    </>
  );
  return (
    <div className="chart">
      <div className="legend">
        {keys.map((k, i) => (
          <button
            key={k}
            aria-pressed={!hidden.includes(k)}
            onClick={() =>
              toggle(
                hidden.includes(k)
                  ? hidden.filter((x) => x !== k)
                  : [...hidden, k],
              )
            }
          >
            <i style={{ background: colors[i] }} />
            {k}
          </button>
        ))}
        <small>6 months · PHP · through {to}</small>
      </div>
      {!data.some((r) =>
        flow ? r.Inflow || r.Outflow : r.Revenue || r.Profit || r.Expenses,
      ) ? (
        <div className="blank noChart">
          <ChartNoAxesCombined />
          No {flow ? "cash movements" : "revenue or operating costs"} in these
          six months
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={164}>
          {flow ? (
            <BarChart data={data}>
              {axes}
              {keys.map((k, i) => (
                <Bar
                  key={k}
                  dataKey={k}
                  hide={hidden.includes(k)}
                  fill={colors[i]}
                  radius={[4, 4, 0, 0]}
                  isAnimationActive={false}
                />
              ))}
            </BarChart>
          ) : (
            <AreaChart data={data}>
              <defs>
                <linearGradient id="tint" x1="0" x2="0" y1="0" y2="1">
                  <stop stopColor="var(--chart)" stopOpacity=".32" />
                  <stop offset="1" stopColor="var(--chart)" stopOpacity=".01" />
                </linearGradient>
              </defs>
              {axes}
              {keys.map((k, i) => (
                <Area
                  key={k}
                  dataKey={k}
                  type="monotone"
                  hide={hidden.includes(k)}
                  stroke={colors[i]}
                  strokeWidth={i ? 1.6 : 2.6}
                  strokeDasharray={i === 2 ? "4 5" : undefined}
                  fill={i ? "none" : "url(#tint)"}
                  isAnimationActive={false}
                />
              ))}
            </AreaChart>
          )}
        </ResponsiveContainer>
      )}
    </div>
  );
}
