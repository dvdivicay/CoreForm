import { ledger, today, money, sum, num, type Row } from "./domain";
import { fresh } from "./schema";
export const prompts: Record<string, string[]> = {
  Dashboard: ["Profit this month", "Summarize this month", "What is overdue?"],
  Orders: [
    "Pending orders",
    "Overdue orders",
    "Outstanding balances",
    "Draft a customer message",
  ],
  Products: [
    "Top products",
    "Draft a quotation",
    "Draft a product description",
  ],
  Jobs: ["Failed prints", "Production costs", "Pending orders"],
  Spools: ["Low stock", "Usage this week"],
  Calculator: ["Explain pricing", "Production costs", "Draft a quotation"],
  Expenses: ["Expense trends", "Suggest an expense category"],
  Financing: ["Upcoming installments", "Outstanding balances"],
};
export function classify(q: string) {
  const s = q.toLowerCase();
  const rules: [RegExp, string][] = [
    [/quote|quotation/, "quote"],
    [/descript/, "description"],
    [/message|communication|email/, "message"],
    [/categor/, "category"],
    [/top|highest|best.sell|product.*(sales|revenue)/, "products"],
    [/stock|running low|are low|shortage|reorder/, "stock"],
    [/consum|usage|used/, "usage"],
    [/balance|receivable|unpaid/, "balances"],
    [/financ|installment|repayment/, "financing"],
    [/overdue|late order|priorit/, "overdue"],
    [/pending|queue|orders|due date/, "pending"],
    [/fail|reprint/, "failures"],
    [/cost|pricing|price/, "costs"],
    [/summary|summar|trend|performance|expense|report/, "summary"],
    [/profit|earnings/, "profit"],
    [/revenue|sales/, "revenue"],
  ];
  return rules.find(([regex]) => regex.test(s))?.[1] || "help";
}
export function signals(rows: Row[], now = today()) {
  const l = ledger(rows),
    options = ["Review monthly results"];
  const month = now.slice(0, 7);
  const priorDate = new Date(month + "-01");
  priorDate.setUTCMonth(priorDate.getUTCMonth() - 1);
  const prior = priorDate.toISOString().slice(0, 7);
  const hourly = (prefix: string) => {
    const jobs = l
      .all("Jobs")
      .filter(
        (j) =>
          ["Completed", "Failed"].includes(j.status) &&
          j.date <= now &&
          j.date.startsWith(prefix) &&
          (num(j, "hours") || num(j, "minutes")),
      );
    const minutes = sum(jobs, (j) => num(j, "hours") * 60 + num(j, "minutes"));
    return jobs.length >= 2 && minutes > 0 ? sum(jobs, l.jobCost) / minutes : 0;
  };
  const baseline = hourly(prior);
  if (baseline > 0 && hourly(month) > baseline * 1.2)
    options.push("Review higher job costs per hour");
  const current = l.metrics(month + "-01", now);
  const previous = l.metrics(
    prior + "-01",
    new Date(Date.parse(month + "-01") - 86400000).toISOString().slice(0, 10),
  );
  if (
    previous.sales > 0 &&
    current.sales > 0 &&
    previous.gross / previous.sales - current.gross / current.sales >= 0.05
  )
    options.push("Review declining gross margin");
  if (l.all("Spools").some((s) => l.stock(s) <= num(s, "threshold")))
    options.push("Check low stock before scheduling");
  if (
    l
      .all("Orders")
      .some(
        (r) =>
          r.due &&
          r.due < now &&
          !["Cancelled", "Delivered", "Completed"].includes(r.status),
      )
  )
    options.push("Prioritize overdue orders");
  if (
    l
      .all("Jobs")
      .filter(
        (r) =>
          r.status === "Failed" &&
          r.date <= now &&
          r.date.startsWith(now.slice(0, 7)),
      ).length >= 2
  )
    options.push("Investigate repeat print failures");
  if (l.all("Installments").some((r) => !r.paid && r.due && r.due <= now))
    options.push("Review installments due");
  if (l.all("Orders").some((r) => l.recognized(r) && l.balance(r) > 0))
    options.push("Review open receivables");
  return options;
}
export type Answer = {
  heading: string;
  value?: string;
  body: string;
  draft?: Row[];
};
const format = (a: string[]) => a.join("\n") || "No matching records.";
export function answer(
  rows: Row[],
  task: string,
  q: string,
  context: string,
  now = today(),
  start?: string,
): Answer {
  const l = ledger(rows),
    d = new Date(now),
    monday = new Date(d.getTime() - ((d.getUTCDay() + 6) % 7) * 86400000)
      .toISOString()
      .slice(0, 10);
  const month = now.slice(0, 7) + "-01";
  const from =
    start ||
    (/today/i.test(q)
      ? now
      : /week/i.test(q) || (task === "usage" && !/month/i.test(q))
        ? monday
        : /year/i.test(q)
          ? now.slice(0, 4) + "-01-01"
          : month);
  if (
    !start &&
    /\b(last|previous|yesterday|tomorrow|next)\b|\b\d{4}\b/i.test(q) &&
    [
      "summary",
      "profit",
      "revenue",
      "costs",
      "usage",
      "failures",
      "products",
    ].includes(task)
  )
    return {
      heading: "Choose a reporting period",
      body: "Ask about today, this week, this month or this year. Use Reports for custom dates.",
    };
  const period = from + " – " + now;
  const within = (date: string) => date >= from && date <= now;
  const m = l.metrics(from, now);
  const orders = l.all("Orders"),
    pending = orders
      .filter(
        (r) => !["Delivered", "Completed", "Cancelled"].includes(r.status),
      )
      .sort((a, b) => (a.due || "9999").localeCompare(b.due || "9999"));
  const products = l.all("Products").filter((p) => p.status !== "Archived");
  const product =
    products.find((p) => p.id === context) ||
    products
      .filter((p) => p.name)
      .sort((a, b) => b.name.length - a.name.length)
      .find((p) => q.toLowerCase().includes(p.name.toLowerCase()));
  const jobs = l.all("Jobs").filter((r) => within(r.date));
  switch (task) {
    case "profit":
      return {
        heading: "Net operating profit · " + period,
        value: money(m.profit),
        body:
          "Gross profit " +
          money(m.gross) +
          " less operating expenses " +
          money(m.expenses) +
          ".",
      };
    case "revenue":
      return {
        heading: "Earned revenue · " + period,
        value: money(m.sales),
        body: "Net collections " + money(m.collections),
      };
    case "summary": {
      const prior = new Date(from);
      prior.setUTCDate(prior.getUTCDate() - 1);
      const end = prior.toISOString().slice(0, 10);
      const start = new Date(
        prior.getTime() - (Date.parse(now) - Date.parse(from)),
      )
        .toISOString()
        .slice(0, 10);
      const before = l.metrics(start, end);
      return {
        heading: "Business summary · " + period,
        value: money(m.profit) + " net",
        body: [
          "Revenue " + money(m.sales),
          "Operating expenses " + money(m.expenses),
          "Closing cash " + money(m.cash),
          "Change vs " + start + " – " + end,
          "Revenue " +
            money(m.sales - before.sales) +
            " · Expenses " +
            money(m.expenses - before.expenses),
        ].join("\n"),
      };
    }
    case "products": {
      const totals = new Map<string, number>();
      for (const o of orders.filter(
        (r) => l.recognized(r) && within(r.earned),
      )) {
        const items = l.linked(o),
          base = sum(items, (i) => i.amount * i.quantity);
        for (const item of items)
          if (item.product && base)
            totals.set(
              item.product,
              (totals.get(item.product) || 0) +
                Math.round(((item.amount * item.quantity) / base) * l.value(o)),
            );
      }
      return {
        heading: "Allocated product revenue · " + period,
        body: format(
          [...totals]
            .sort((a, b) => b[1] - a[1])
            .slice(0, 10)
            .map(([id, v]) => (l.find(id)?.name || id) + " · " + money(v)),
        ),
      };
    }
    case "stock":
      return {
        heading: "At or below reorder level",
        body: format(
          l
            .all("Spools")
            .filter((r) => l.stock(r) <= num(r, "threshold"))
            .map(
              (r) =>
                r.name +
                " · " +
                r.material +
                " " +
                r.color +
                " · " +
                l.stock(r) / 1000 +
                " g",
            ),
        ),
      };
    case "usage":
      return {
        heading: "Net recorded consumption · " + period,
        value:
          sum(
            l
              .all("Usage")
              .filter((u) => within(u.date) && !l.reversed.has(u.id)),
            (r) => r.weight,
          ) /
            1000 +
          " g",
        body: "Includes support, purge and failed-print waste.",
      };
    case "pending":
    case "overdue": {
      const a = pending.filter(
        (r) => task === "pending" || (r.due && r.due < now),
      );
      return {
        heading: task === "pending" ? "Open orders" : "Overdue orders",
        value: String(a.length),
        body: format(
          a.map(
            (r) => r.name + " · " + r.status + " · " + (r.due || "No deadline"),
          ),
        ),
      };
    }
    case "balances":
      return {
        heading: "Recognized orders with unpaid balances",
        body: format(
          orders
            .filter((r) => l.recognized(r) && l.balance(r) > 0)
            .map(
              (r) =>
                r.id +
                " · " +
                money(l.balance(r)) +
                (r.due ? " · order due " + r.due : ""),
            ),
        ),
      };
    case "financing":
      return {
        heading: "Unpaid installments",
        body: format(
          l
            .all("Installments")
            .filter((i) => !i.paid)
            .sort((a, b) => a.due.localeCompare(b.due))
            .map((r) => r.due + " · " + money(r.amount)),
        ),
      };
    case "failures":
      return {
        heading: "Failed jobs · " + period,
        body: format(
          jobs
            .filter((r) => r.status === "Failed")
            .map(
              (r) => r.name + " · " + r.failure + " · " + money(l.jobCost(r)),
            ),
        ),
      };
    case "costs": {
      const running = sum(jobs, (j) => num(j, "running")),
        total = sum(jobs, l.jobCost);
      return {
        heading: "Recorded job costs · " + period,
        value: money(total),
        body:
          "Material " +
          money(total - running) +
          " · Machine and power " +
          money(running) +
          ". Failed attempts account for " +
          money(
            sum(
              jobs.filter((j) => j.status === "Failed"),
              l.jobCost,
            ),
          ) +
          ". The calculator applies risk to material, electricity and machine time before labor. Margin pricing divides cost by one minus the margin.",
      };
    }
    case "description":
    case "quote": {
      if (!product)
        return {
          heading: "Product needed",
          body: "Select an active product in the context menu, then repeat your request.",
        };
      if (task === "description")
        return {
          heading: "Description draft",
          body: [
            product.name,
            product.category,
            product.material,
            product.color,
          ]
            .filter(Boolean)
            .join(" · "),
        };
      if (product.amount == null)
        return {
          heading: "Price missing",
          body: "Set the catalog price first.",
        };
      return {
        heading: "Quotation draft · one unit",
        value: money(product.amount),
        body:
          product.name +
          " · Choose a customer and verify the price in the editor.",
        draft: [
          { ...fresh("Quotes"), name: product.name },
          {
            ...fresh("Lines"),
            product: product.id,
            name: product.name,
            amount: product.amount,
            estimated: num(product, "estimated"),
            grams: num(product, "grams"),
            hours: num(product, "hours"),
          },
        ],
      };
    }
    case "message": {
      const o = orders.find(
        (r) => r.id === context || q.toLowerCase().includes(r.id.toLowerCase()),
      );
      return {
        heading: "Message draft",
        body: o
          ? "Hello, here is an update on " +
            o.name +
            ". Current status: " +
            o.status +
            ". Please let us know if you have any questions."
          : "Select an order in the context menu to draft an update.",
      };
    }
    case "category":
      return {
        heading: "Category suggestion",
        body: /\bpla\b|petg|spool|filament/i.test(q)
          ? "Filament · Inventory"
          : /power|electric/i.test(q)
            ? "Electricity · Electricity allocation"
            : /courier|shipping/i.test(q)
              ? "Delivery · Check whether already allocated to the order."
              : "Enter the expense description with your request, then review the category manually.",
      };
    default:
      return {
        heading: "Available tools",
        body: "Ask about profit, sales, expenses, stock, material usage, orders, balances, print costs, installments or product drafts. Financial summaries default to this month.",
      };
  }
}
