import { answer, classify, type Answer } from "./assistantTools";
import { ledger, money, num, sum, today, type Row } from "./domain";
import { groups } from "./schema";
import { prepareDraft } from "./drafts";

type Period = { from: string; to: string };
type Metric = "revenue" | "profit" | "expenses" | "cash" | "collections";
type Reading = Period & { metric: Metric; value: number };
export type Memory = {
  readings: Reading[];
  focus?: string;
  results?: string[];
  last?: string;
  period?: Period;
  pending?: string;
};
export type Reply = Answer & {
  route?: { page: string; period?: Period; ids?: string[] };
  focus?: string;
};
export const empty = (): Memory => ({ readings: [] });
const date = (d: Date) => d.toISOString().slice(0, 10);
function range(q: string, now: string): Period | undefined {
  const iso = q.match(/\b\d{4}-\d\d-\d\d\b/g);
  if (iso) {
    if (
      iso.some((s) => isNaN(Date.parse(s)) || date(new Date(s)) !== s) ||
      iso.length > 2 ||
      iso[0] > iso.at(-1)!
    )
      return;
    return { from: iso[0], to: iso.at(-1)! };
  }
  if (/\b(next|tomorrow)\b/.test(q)) return;
  const prior = /last|previous/.test(q);
  const d = new Date(now);
  if (/yesterday/.test(q)) {
    d.setUTCDate(d.getUTCDate() - 1);
    return { from: date(d), to: date(d) };
  }
  if (/today/.test(q)) return { from: now, to: now };
  if (/week/.test(q)) {
    d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7) - (prior ? 7 : 0));
    const from = date(d);
    d.setUTCDate(d.getUTCDate() + 6);
    return { from, to: prior ? date(d) : now };
  }
  if (/year/.test(q)) {
    const year = d.getUTCFullYear() - Number(prior);
    return { from: year + "-01-01", to: prior ? year + "-12-31" : now };
  }
  if (/month/.test(q) && prior) {
    d.setUTCDate(0);
    return { from: date(d).slice(0, 7) + "-01", to: date(d) };
  }
  if (
    /tomorrow|next|last|previous|\b\d{4}\b|\b(?:january|february|march|april|may|june|july|august|september|october|november|december)\b/.test(
      q,
    )
  )
    return;
  return { from: now.slice(0, 7) + "-01", to: now };
}
export function studioSummary(rows: Row[]) {
  const l = ledger(rows);
  const open = l
    .all("Orders")
    .filter(
      (r) => !["Cancelled", "Delivered", "Completed"].includes(r.status),
    ).length;
  const low = l
    .all("Spools")
    .filter((r) => l.stock(r) <= num(r, "threshold")).length;
  const printing = l.all("Jobs").filter((r) => r.status === "Printing").length;
  return { open, printing, low };
}
export function greeting(
  rows: Row[],
  hour = Number(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Manila",
      hour: "2-digit",
      hourCycle: "h23",
    }).format(new Date()),
  ),
) {
  const { open, low } = studioSummary(rows);
  return (
    "Good " +
    (hour < 12 ? "morning" : hour < 18 ? "afternoon" : "evening") +
    ", Jay. Studio is ready. " +
    open +
    " open " +
    (open === 1 ? "order" : "orders") +
    ". " +
    low +
    " " +
    (low === 1 ? "spool" : "spools") +
    " at or below reorder level."
  );
}
const aliases: Record<string, string> = {
  inventory: "Spools",
  filament: "Spools",
  stock: "Spools",
  calculator: "Calculator",
  quotation: "Quotes",
  report: "Reports",
  "print jobs": "Jobs",
  maintenance: "Service",
  backups: "Recovery",
};
const words = (s: string) =>
  " " +
  s
    .toLowerCase()
    .replace(/[^\p{L}\d]+/gu, " ")
    .trim() +
  " ";
export function converse(
  rows: Row[],
  raw: string,
  mem: Memory,
  modelTask?: string,
  context = "",
  now = today(),
): Reply {
  const l = ledger(rows);
  const q = raw
    .trim()
    .toLowerCase()
    .replace(/^(?:(?:hey|okay) )?core[ ,.!]+/, "");
  const has = (v: unknown) => !!v && words(q).includes(words(String(v)));
  const ask = (body: string) => ({ heading: "A quick question", body });
  if (/^(hello|hey|hi|good morning|brief me|briefing)\b/.test(q))
    return { heading: "Studio briefing", body: greeting(rows) };
  if (
    /\b(delete|save|pay|refund|restore|send|erase|post|modify)\b/.test(q) &&
    !/\bdraft\b/.test(q)
  )
    return {
      heading: "Review required",
      body: "I can look up records and prepare drafts. Use the editor to confirm changes.",
    };
  if (/\bcompare|difference|how much (more|less)/.test(q)) {
    const [a, b] = mem.readings;
    if (!a || !b || a.metric !== b.metric)
      return ask(
        "Which two periods should I compare? Ask for the same metric twice.",
      );
    const [first, last] = a.from <= b.from ? [a, b] : [b, a];
    const delta = last.value - first.value;
    return {
      heading: "Change in " + a.metric,
      value: money(delta),
      body:
        first.from +
        " to " +
        first.to +
        " vs " +
        last.from +
        " to " +
        last.to +
        ". " +
        (first.value > 0
          ? ((100 * delta) / first.value).toFixed(1) + "% change."
          : "No positive baseline for a percentage."),
    };
  }
  const when = range(q, now);
  if (!when)
    return ask(
      "Which dates? Use YYYY-MM-DD or give a range with two such dates.",
    );
  const { from, to } = when;
  const period = from + " to " + to;
  const metric: Metric | undefined =
    /product.*(sales|revenue|profit)|highest|top product/.test(q)
      ? undefined
      : /profit|net income/.test(q)
        ? "profit"
        : /revenue|sales|earn\b|financially/.test(q)
          ? "revenue"
          : /collection/.test(q)
            ? "collections"
            : /cash (flow|balance)/.test(q)
              ? "cash"
              : /expenses?/.test(q)
                ? "expenses"
                : undefined;
  if (/^(?:cancel|discard|never mind)/.test(q)) {
    mem.pending = undefined;
    return { heading: "Cancelled", body: "No changes made." };
  }
  const command = /\b(open|go to|show|take me|navigate|find|bring up)\b/.test(
    q,
  );
  const page =
    Object.values(groups).flat().find(has) ||
    Object.entries(aliases).find(([k]) => has(k))?.[1];
  if (
    command &&
    page &&
    !(
      page === "Spools" &&
      /petg|pla|abs|tpu|nylon|blue|red|green|yellow|black|white/.test(q)
    ) &&
    !/pending|overdue|low|stock|orders? for|jobs? for|balance|draft|prepare/.test(
      q,
    ) &&
    (!metric ||
      page === "Reports" ||
      page === "Cash flow" ||
      page === "Expenses")
  ) {
    return {
      heading: page,
      body: "Opening " + page + ".",
      route: { page, period: when },
    };
  }
  const allOrders = l.all("Orders");
  const explicit = allOrders.filter((r) => has(r.id));
  const order = explicit.length
    ? explicit
    : allOrders.filter(
        (r) => has(r.name) && /order|status|balance|message/.test(q),
      );
  const customers = l.all("Customers").filter((r) => has(r.name) || has(r.id));
  const products = l
    .all("Products")
    .filter((r) => r.status !== "Archived" && (has(r.name) || has(r.id)));
  const ordinal = ["first", "second", "third", "fourth", "fifth"].findIndex(
    has,
  );
  const prior = ordinal >= 0 ? mem.results?.[ordinal] : mem.focus;
  const follow =
    /\b(that|those|it|details|second|first|third|fourth|fifth)\b/.test(q);
  const ref = follow && prior ? l.find(prior) : undefined;
  if (ordinal >= 0 && !ref)
    return ask("Which item? Please give its name or ID.");
  if (order.length > 1 || customers.length > 1 || products.length > 1)
    return ask("More than one record matches. Which ID do you mean?");
  const customer =
    customers[0] ||
    (ref?.kind === "Customers"
      ? ref
      : ref?.kind === "Orders" && /customer/.test(q)
        ? l.find(ref.customer)
        : undefined);
  const linked = customer
    ? l.all("Orders").filter((o) => o.customer === customer.id)
    : [];
  const o =
    order[0] ||
    (ref?.kind === "Orders" ? ref : undefined) ||
    (linked.length === 1 ? linked[0] : undefined);
  const product = products[0] || (ref?.kind === "Products" ? ref : undefined);
  const chosen = product || o || customer;
  const id = chosen?.id || context;
  if (chosen) mem.focus = chosen.id;
  if (
    /draft|prepare|create|quote|quotation|message|description/.test(q) ||
    mem.pending
  ) {
    const result = prepareDraft(rows, q, mem, id, customer?.id);
    if (result) return result;
  }
  if (
    customer &&
    /balance|customer|details|owe/.test(q) &&
    !/\border\b/.test(q)
  ) {
    mem.focus = customer.id;
    return {
      heading: customer.name,
      value: money(
        sum(
          linked.filter((r) => l.recognized(r) && l.balance(r) > 0),
          l.balance,
        ),
      ),
      body: "Outstanding recognized balances. " + linked.length + " orders.",
    };
  }
  if (o && (/order|details|balance|status|that/.test(q) || has(o.id))) {
    mem.focus = o.id;
    return {
      heading: o.name,
      value: money(l.balance(o)),
      body:
        o.id +
        " · " +
        o.status +
        " · remaining balance. Due " +
        (o.due || "date unset"),
      route: command ? { page: "Orders", ids: [o.id] } : undefined,
    };
  }
  if (
    product &&
    /details|product|that/.test(q) &&
    !/(profit|revenue|sales)/.test(q)
  )
    return {
      heading: product.name,
      body: [product.material, product.color, product.category]
        .filter(Boolean)
        .join(" · "),
      value: product.amount == null ? "Price unset" : money(product.amount),
    };
  if (/pending|overdue|orders? for|my orders/.test(q)) {
    if (/orders? for/.test(q) && !customer)
      return ask("Which customer or order ID should I look up?");
    const task = /overdue/.test(q) ? "overdue" : "pending";
    const filtered = (customer ? linked : l.all("Orders"))
      .filter(
        (r) =>
          !["Completed", "Cancelled", "Delivered"].includes(r.status) &&
          (task === "pending" || (r.due && r.due < now)),
      )
      .sort((a, b) => (a.due || "9999").localeCompare(b.due || "9999"));
    mem.results = filtered.map((r) => r.id);
    mem.focus = filtered.length === 1 ? filtered[0].id : customer?.id;
    return {
      ...answer(customer ? linked : rows, task, q, id, now),
      route: command ? { page: "Orders", ids: mem.results } : undefined,
    };
  }
  if (
    /order|customer/.test(q) &&
    !/balance|message|draft|top|revenue|profit/.test(q)
  )
    return ask("Which order ID or customer do you mean?");
  if (
    /\b(stock|inventory|spools?|filament)\b/.test(q) &&
    !/(usage|consum|used|cost)/.test(q)
  ) {
    const all = l.all("Spools");
    const filters = [
      ...new Set(
        all.flatMap((s) => [s.material, s.color, s.id, s.name]).filter(has),
      ),
    ];
    const keyword =
      q.match(
        /\b(pla|petg|abs|tpu|asa|nylon|black|white|red|yellow|blue|green)\b/g,
      ) || [];
    const match = all.filter(
      (s) =>
        [...filters, ...keyword].every((k) =>
          words([s.material, s.color, s.id, s.name].join(" ")).includes(
            words(String(k)),
          ),
        ) &&
        (!/low|shortage|reorder/.test(q) || l.stock(s) <= num(s, "threshold")),
    );
    return {
      heading: "Filament stock",
      value: sum(match, l.stock) / 1000 + " g",
      body:
        match
          .map((s) =>
            [s.name, s.material, s.color, l.stock(s) / 1000 + " g"].join(" "),
          )
          .join("\n") || "No matching spools.",
      route: command
        ? { page: "Spools", ids: match.map((s) => s.id) }
        : undefined,
    };
  }
  if (
    /jobs|production records|printer status/.test(q) &&
    !/fail|cost/.test(q)
  ) {
    const printer = l.all("Printers").find((r) => has(r.name) || has(r.id));
    const jobs = l
      .all("Jobs")
      .filter(
        (r) =>
          r.date >= from &&
          r.date <= to &&
          (!printer || r.printer === printer.id),
      );
    return {
      heading: (printer?.name || "Jobs") + " · " + period,
      body:
        jobs.map((r) => r.name + " · " + r.status).join("\n") ||
        "No matching jobs.",
      route: command ? { page: "Jobs", ids: jobs.map((j) => j.id) } : undefined,
    };
  }
  if (/transactions/.test(q)) {
    const flows = l.flows.filter((r) => r.date >= from && r.date <= to);
    return {
      heading: "Net cash movement · " + period,
      value: money(sum(flows, (r) => r.amount)),
      body: flows.length + " cash transactions.",
    };
  }
  const task = modelTask || classify(q);
  const previous = mem.readings.at(-1);
  const followPeriod =
    !metric &&
    /how about|what about|last month|previous month|yesterday|last week|this month|this week|this year/.test(
      q,
    ) &&
    classify(q) === "help";
  if (followPeriod && !previous)
    return ask("Which metric should I check for that period?");
  const key =
    (modelTask === "profit" && /earn\b/.test(q) ? "profit" : metric) ||
    (followPeriod
      ? previous?.metric
      : task === "profit" || task === "revenue"
        ? task
        : undefined);
  if (key && !/draft|prepare|create|trend|summary/.test(q)) {
    const m = l.metrics(from, to);
    const value = key === "revenue" ? m.sales : m[key];
    mem.readings = [...mem.readings.slice(-1), { ...when, metric: key, value }];
    const label = {
      revenue: "Recognized revenue",
      profit: "Net operating profit",
      cash: "Closing cash",
      expenses: "Operating expenses",
      collections: "Net collections",
    }[key];
    const body =
      "Gross profit " +
      money(m.gross) +
      ". Operating expenses " +
      money(m.expenses) +
      ". Net collections " +
      money(m.collections) +
      ".";
    mem.last = body;
    mem.period = when;
    return { heading: label + " · " + period, value: money(value), body };
  }
  if (/more details/.test(q) && mem.last)
    return { heading: "Period details", body: mem.last };
  if (task === "products" || /product.*profit/.test(q)) {
    const totals = new Map<string, number>();
    const profit = /profit/.test(q);
    for (const sale of l
      .all("Orders")
      .filter((s) => l.recognized(s) && s.earned >= from && s.earned <= to)) {
      const items = l.linked(sale),
        base = sum(items, (i) => i.amount * i.quantity);
      for (const item of items)
        if (item.product && base)
          totals.set(
            item.product,
            (totals.get(item.product) || 0) +
              Math.round(
                ((item.amount * item.quantity) / base) *
                  (l.value(sale) - (profit ? l.production(sale) : 0)),
              ),
          );
    }
    const ranked = [...totals]
      .filter(([k]) => !product || k === product.id)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10);
    mem.results = ranked.map(([k]) => k);
    mem.focus = mem.results[0];
    return {
      heading:
        "Allocated product " + (profit ? "profit" : "revenue") + " · " + period,
      body:
        ranked
          .map(([k, v]) => (l.find(k)?.name || k) + " · " + money(v))
          .join("\n") || "No matching records.",
    };
  }
  if (task === "help")
    return ask(
      "Do you mean sales, profit, inventory, orders or another Studio task?",
    );
  return answer(
    rows,
    task,
    q,
    id,
    to,
    task === "usage" && !/week|month|year|today|yesterday|\d{4}/.test(q)
      ? undefined
      : from,
  );
}
