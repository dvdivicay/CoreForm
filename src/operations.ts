import { z } from "zod";
import {
  calculate,
  defaults,
  initial,
  ledger,
  money,
  num,
  sum,
  today,
  type Row,
} from "./domain";
import { fresh, groups, prepare } from "./schema";
import type { Reply } from "./conversation";
import type { Selection } from "./providers";
import {
  plan,
  normalize,
  tools,
  type Facts,
  type Workflow,
  type SessionWork,
} from "./intent";
export type Preferences = {
  preferredMargin?: string;
  preferredMaterial?: string;
  preferredMethod?: string;
};
export type Proposal = Reply & { batch?: Row[]; detail?: [string, string][] };
const number = z
  .string()
  .regex(/^\d{1,8}(\.\d{1,3})?$/)
  .transform(Number);
function amount(s: string) {
  if (!/^\d{1,8}(?:\.\d\d?)?$/.test(s))
    throw Error("Use a peso amount with up to two decimal places.");
  return Math.round(+s * 100);
}
const word = (text: string, v: unknown) =>
  !!v &&
  (" " + normalize(text).replace(/[^\p{L}\d]+/gu, " ") + " ").includes(
    " " + normalize(String(v)).replace(/[^\p{L}\d]+/gu, " ") + " ",
  );
function day(value: string | undefined, now: string) {
  if (!value || value === "today") return now;
  const d = new Date(now);
  const match = [
    "sunday",
    "monday",
    "tuesday",
    "wednesday",
    "thursday",
    "friday",
    "saturday",
  ].findIndex((x) => "next " + x === value);
  const offset =
    value === "tomorrow"
      ? 1
      : value === "yesterday"
        ? -1
        : match >= 0
          ? (7 + match - d.getUTCDay()) % 7 || 7
          : 0;
  if (offset) {
    d.setUTCDate(d.getUTCDate() + offset);
    return d.toISOString().slice(0, 10);
  }
  if (
    !/^\d{4}-\d\d-\d\d$/.test(value) ||
    !Number.isFinite(Date.parse(value)) ||
    new Date(value).toISOString().slice(0, 10) !== value
  )
    throw Error("Please give a valid calendar date in YYYY-MM-DD format.");
  return value;
}
function time(text: string) {
  const parts = text.match(/^(\d{1,2})(?::(\d\d))?\s*(am|pm)?$/);
  if (
    !parts ||
    +parts[1] > 23 ||
    +(parts[2] || 0) > 59 ||
    (parts[3] && (+parts[1] < 1 || +parts[1] > 12))
  )
    throw Error("Check the schedule time.");
  const h = parts[3]
    ? (+parts[1] % 12) + (parts[3] === "pm" ? 12 : 0)
    : +parts[1];
  return String(h).padStart(2, "0") + ":" + (parts[2] || "00");
}
export function propose(
  rows: Row[],
  raw: string,
  session: SessionWork,
  selection?: Selection,
  prefs: Preferences = {},
  context = "",
  now = today(),
): Proposal | undefined {
  const q = normalize(raw),
    l = ledger(rows),
    old = session.current;
  const question = (body: string) => ({ heading: "A quick question", body });
  if (/^(cancel|discard|never mind|forget it|stop)\b/.test(q)) {
    session.current = session.previous = undefined;
    return {
      heading: "Cancelled",
      body: "I cleared the draft. Nothing was saved.",
    };
  }
  if (
    /^(?:yes|ok|okay|save|confirm|approve|go ahead|do it)(?: it| that)?$/.test(
      q,
    )
  )
    return question(
      "Use the confirmation button on the current preview. Voice alone cannot save a record.",
    );
  if (/\b(?:delete|erase|restore|refund|reverse|void)\b/.test(q))
    return question(
      "Please use the dedicated Studio controls to review that operation.",
    );
  if (/^(?:don't|do not|never)\b/.test(q))
    return question("I’ve left the records unchanged.");
  let w: Workflow | undefined;
  try {
    if (/^undo\b/.test(q)) {
      if (!session.previous)
        return question("There is no earlier draft step to restore.");
      w = structuredClone(session.previous);
      session.previous = undefined;
    } else {
      w = plan(raw, selection, old);
      if (!w) return;
      if (old) session.previous = structuredClone(old);
    }
    const { task, facts: f } = w;
    const [heading, permission] = tools[task];
    const sale = ["price", "prepare_quote", "prepare_order"].includes(task);
    if (permission === "draft" || task === "price") session.current = w;
    const ask = (key: keyof Facts, body: string) => {
      w!.awaiting = key;
      if (permission === "read" && task !== "price") session.current = w;
      return question(body);
    };
    const pick = (kind: string, key: keyof Facts, candidates = l.all(kind)) => {
      const byId = candidates.filter((r) => word(q, r.id));
      const byName = candidates.filter((r) => r.name && word(q, r.name));
      const choices = byId.length
        ? byId
        : byName.length
          ? byName
          : candidates.filter((r) =>
              [f[key], context].some(
                (x) =>
                  !!x &&
                  [r.id, r.name].some(
                    (k) => k && normalize(k) === normalize(x),
                  ),
              ),
            );
      if (choices.length > 1) {
        w!.awaiting = key;
        throw Error(
          "Which " +
            kind.toLowerCase() +
            " record? Please give one ID. " +
            choices
              .slice(0, 5)
              .map((r) => r.id)
              .join(", "),
        );
      }
      const record = choices[0];
      if (record) f[key] = record.id;
      return record;
    };
    const cfg = l.find("business");
    const date = day(f.date, now);
    const newRow = (kind: string) => ({ ...fresh(kind), date });
    function review(
      records: Row[],
      body: string,
      detail: [string, string][] = [],
      value?: string,
    ): Proposal {
      const batch: Row[] = [];
      for (const record of records) {
        const row = prepare({ ...record }, [...batch, ...rows]);
        const signature: Record<string, string[]> = {
          Payments: ["sale", "date", "amount", "method"],
          Expenses: ["name", "date", "amount"],
          Usage: ["job", "spool", "weight", "date"],
          Adjustments: ["spool", "weight", "date"],
          Spools: ["name", "date", "weight", "amount"],
          Jobs: ["sale", "name", "printer", "date", "status"],
          Installments: ["account", "due", "paid"],
          Customers: ["name"],
        };
        const keys = signature[row.kind];
        if (
          keys &&
          l
            .all(row.kind)
            .some(
              (r) =>
                r.id !== row.id &&
                keys.every(
                  (k) =>
                    String(r[k] ?? "").toLowerCase() ===
                    String(row[k] ?? "").toLowerCase(),
                ),
            )
        )
          throw Error(
            "I found a matching entry. Check it in Studio before recording another.",
          );
        if (
          ["Orders", "Quotes"].includes(row.kind) &&
          l
            .all(row.kind)
            .some(
              (r) =>
                r.customer === row.customer &&
                r.date === row.date &&
                normalize(r.name || "") === normalize(row.name) &&
                l
                  .linked(r)
                  .some(
                    (i) =>
                      i.quantity === records.at(-1)?.quantity &&
                      i.amount === records.at(-1)?.amount,
                  ),
            )
        )
          throw Error(
            "This looks like an existing sale. Check that record first.",
          );
        batch.push(row);
      }
      return {
        heading,
        value,
        body: body + " Review the details before confirming.",
        detail,
        batch,
      };
    }
    if (
      /-\s*\d/.test(
        q
          .replace(/\b\d{4}-\d\d-\d\d\b/g, "")
          .replace(/\b[a-z]+-[\da-z]+\b/g, ""),
      )
    )
      throw Error("Please use a positive quantity or amount.");
    if (task === "navigate") {
      const page = Object.values(groups)
        .flat()
        .find((p) => word(q, p) || normalize(p) === f.page);
      return page
        ? { heading: page, body: "Opening " + page + ".", route: { page } }
        : undefined;
    }
    if (task === "cash")
      return {
        heading: "Closing cash",
        value: money(l.metrics(now.slice(0, 7) + "-01", now).cash),
        body: "Net recorded cash through " + now + ".",
        route: { page: "Cash flow" },
      };
    if (task === "compare_months") {
      const first = now.slice(0, 7) + "-01",
        d = new Date(first);
      d.setUTCDate(0);
      const end = d.toISOString().slice(0, 10);
      const before = l.metrics(end.slice(0, 7) + "-01", end).sales,
        current = l.metrics(first, now).sales;
      return {
        heading: "Change in recognized revenue",
        value: money(current - before),
        body:
          "This month to date " +
          money(current) +
          ". Last full month " +
          money(before) +
          ".",
        route: { page: "Reports" },
      };
    }
    if (task === "spending") {
      const totals = new Map<string, number>();
      for (const r of l
        .all("Expenses")
        .filter(
          (r) =>
            r.type === "Operating" &&
            r.date >= now.slice(0, 7) + "-01" &&
            r.date <= now,
        ))
        totals.set(
          r.category || "Other",
          (totals.get(r.category || "Other") || 0) + r.amount,
        );
      return {
        heading: "Operating expenses this month",
        body:
          [...totals]
            .sort((a, b) => b[1] - a[1])
            .map(([k, n]) => k + " " + money(n))
            .join("\n") || "No operating expenses recorded.",
        route: { page: "Expenses" },
      };
    }
    if (task === "inventory_value") {
      const stock = l.all("Spools").filter((s) => s.weight > 0);
      return {
        heading: "Remaining filament",
        value: money(sum(stock, (s) => l.cost(s, l.stock(s)))),
        body:
          "At recorded spool costs. " +
          stock.length +
          " spools with starting weights.",
        route: { page: "Spools" },
      };
    }
    if (task === "schedule" || task === "production_hours") {
      const jobs = l
        .all("Jobs")
        .filter((j) =>
          task === "schedule"
            ? String(j.scheduled || "").startsWith(date)
            : ["Completed", "Failed"].includes(j.status) &&
              (j.completed || j.date) >= now.slice(0, 7) + "-01" &&
              (j.completed || j.date) <= now,
        );
      return {
        heading:
          task === "schedule"
            ? "Scheduled on " + date
            : "Completed and failed jobs this month",
        value:
          task === "production_hours"
            ? sum(
                jobs,
                (j) => num(j, "hours") + num(j, "minutes") / 60,
              ).toFixed(2) + " h"
            : undefined,
        body:
          jobs
            .map((j) => j.name + " " + (j.scheduled || j.status))
            .join("\n") || "No matching jobs.",
        route: { page: "Jobs", ids: jobs.map((j) => j.id) },
      };
    }
    if (
      task === "prepare_payment" ||
      task === "prepare_expense" ||
      task === "prepare_installment"
    ) {
      const stated = String(cfg?.methods || "Cash,GCash")
        .split(",")
        .map((s) => s.trim())
        .filter((m) => word(q, m));
      if (stated.length > 1)
        return ask("method", "Which single payment method should I use?");
      if (stated.length) f.method = stated[0];
    }
    let customer = pick("Customers", "customer");
    const named =
      q.match(
        /(?:\b(?:for|from|customer|client|assigned to)\s+(?:mr\.? |ms\.? )?)([a-z][a-z'-]*(?: [a-z'-]+)?)(?=[.,]|$| (?:for|with|on|through|via|in|who|and|to)\b)/,
      )?.[1] || q.match(/^([a-z]+) (?:just |has )?(?:ordered|paid)/)?.[1];
    if (
      !customer &&
      named &&
      !/^(?:a |the |my |php|petg|pla|cash|gcash|packaging|tomorrow|today)/.test(
        named,
      )
    )
      f.customer ??= named;
    if (!customer && f.customer) {
      const matches = l
        .all("Customers")
        .filter((r) => word(r.name, f.customer));
      if (matches.length > 1)
        return ask(
          "customer",
          "Which customer ID, Jay? " +
            matches
              .slice(0, 4)
              .map((r) => r.name + " " + r.id)
              .join(", "),
        );
      customer = matches[0];
    }
    if (customer) f.customer = customer.id;
    if (task === "customer_history") {
      if (!customer)
        return ask("customer", "Which customer name or ID should I look up?");
      const orders = l
        .all("Orders")
        .filter((r) => r.customer === customer.id && r.status !== "Cancelled");
      return {
        heading: customer.name + " · open balances",
        value: money(sum(orders, (r) => Math.max(0, l.balance(r)))),
        body:
          orders
            .map(
              (r) =>
                r.id +
                " " +
                r.name +
                " · " +
                r.status +
                " · " +
                money(l.balance(r)),
            )
            .join("\n") || "No active orders.",
        route: { page: "Orders", ids: orders.map((r) => r.id) },
      };
    }
    if (task === "prepare_customer" || task === "update_customer") {
      if (task === "prepare_customer" && customer)
        return question(
          "That customer already exists as " +
            customer.id +
            ". Would you like to update their details?",
        );
      if (task === "update_customer" && !customer)
        return ask("customer", "Which existing customer ID should I update?");
      if (!customer && !f.customer)
        return ask("customer", "What is the customer's name?");
      if (customer && !f.phone && !f.email)
        return ask("phone", "What phone number or email should I use?");
      return review(
        [
          {
            ...(customer || newRow("Customers")),
            name: customer?.name || f.customer!,
            ...(f.email ? { email: f.email } : {}),
            ...(/phone|mobile|\+?\d{9}/.test(q) && f.phone
              ? { phone: f.phone }
              : {}),
          },
        ],
        customer
          ? "Update " + customer.name + "."
          : "Create " + f.customer + ".",
      );
    }
    if (task === "prepare_expense" && !f.category)
      f.category = q.match(
        /\b(packaging|filament|electricity|tools|maintenance|marketing|delivery|transportation|consumables)\b/,
      )?.[1];
    const amountDue = f.amount ? amount(f.amount) : 0;
    const methods = String(cfg?.methods || "Cash,GCash")
      .split(",")
      .map((s) => s.trim());
    const method =
      methods.find((m) => word(q, m)) ||
      methods.find(
        (m) =>
          normalize(m) === normalize(f.method || prefs.preferredMethod || ""),
      );
    if (method) f.method = method;
    const orders = l
      .all("Orders")
      .filter(
        (o) =>
          (!customer || o.customer === customer.id) && o.status !== "Cancelled",
      );
    const order = ["prepare_payment", "prepare_job", "update_job"].includes(
      task,
    )
      ? pick("Orders", "order", orders) ||
        (customer && orders.length === 1 && !f.order ? orders[0] : undefined)
      : undefined;
    if (
      ["prepare_payment", "prepare_expense", "prepare_installment"].includes(
        task,
      )
    ) {
      if (date > now)
        return ask(
          "date",
          "What was the actual transaction date? A future date cannot be paid yet.",
        );
      if (task === "prepare_payment" && !order)
        return ask(
          "order",
          "Which order ID was paid? " +
            (customer ? orders.map((o) => o.id + " " + o.name).join(", ") : ""),
        );
      const balance = order ? l.balance(order) : 0;
      const total =
        task === "prepare_payment" && w.settle && !amountDue
          ? balance
          : amountDue;
      if (task === "prepare_payment" && (balance <= 0 || total > balance))
        return ask(
          "amount",
          "The outstanding balance is " +
            money(balance) +
            ". Please check the payment.",
        );
      const account =
        task === "prepare_installment"
          ? pick("Financing", "account")
          : undefined;
      if (task === "prepare_installment" && !account)
        return ask("account", "Which financing account ID was paid?");
      const dues = account
        ? l
            .all("Installments")
            .filter(
              (i) =>
                i.account === account.id &&
                !i.paid &&
                i.due?.startsWith((f.due || date).slice(0, 7)),
            )
        : [];
      const due =
        dues.find((i) => word(q, i.id)) ||
        (dues.length === 1 ? dues[0] : undefined);
      if (account && !due)
        return ask(
          "due",
          "Which unpaid installment ID and due month? " +
            dues.map((i) => i.id).join(", "),
        );
      if (!total)
        return ask(
          "amount",
          "How many pesos did you " +
            (order && task === "prepare_payment" ? "receive" : "pay") +
            "?",
        );
      if (!method) return ask("method", "Which payment method did you use?");
      const details: [string, string][] = [
        ["Method", method],
        ["Paid", date],
      ];
      if (order && task === "prepare_payment")
        return review(
          [
            {
              ...newRow("Payments"),
              sale: order.id,
              method,
              amount: total,
              type: w.deposit
                ? "Deposit"
                : total === balance
                  ? "Balance"
                  : "Partial",
            },
          ],
          "Apply " +
            money(total) +
            " to " +
            order.name +
            " for " +
            (l.find(order.customer)?.name || order.customer) +
            ".",
          [...details, ["Balance after", money(balance - total)]],
          money(total),
        );
      if (account && due) {
        if (total !== due.amount || total > l.financing(account))
          return ask(
            "amount",
            "That does not match the unpaid installment and financing balance. Check Financing.",
          );
        return review(
          [{ ...due, paid: date, method }],
          "Mark " + account.name + " paid for " + due.due + ".",
          details,
          money(total),
        );
      }
      const category =
        [
          "Filament",
          "Electricity",
          "Packaging",
          "Consumables",
          "Printer Maintenance",
          "Replacement Parts",
          "Tools",
          "Marketing",
          "Delivery",
          "Transportation",
          "Other Expenses",
        ].find((c) => word(q, c) || normalize(c) === f.category) ||
        (/petg|pla|spool/.test(q) ? "Filament" : undefined);
      if (!category)
        return ask("category", "What expense category should I use?");
      f.category = normalize(category);
      return review(
        [
          {
            ...newRow("Expenses"),
            paid: date,
            method,
            category,
            type: category === "Filament" ? "Inventory" : "Operating",
            name: [f.color, f.material, category].filter(Boolean).join(" "),
            amount: total,
          },
        ],
        "Record " + category + " as a paid expense.",
        details,
        money(total),
      );
    }

    if (!f.material && prefs.preferredMaterial && sale && !f.spool)
      f.material = prefs.preferredMaterial;
    const grams = f.grams ? number.parse(f.grams) : 0;
    const hours = f.hours ? number.parse(f.hours) : 0,
      minutes = f.minutes ? number.parse(f.minutes) : 0;
    if (minutes >= 60 && hours)
      return ask(
        "minutes",
        "Please give minutes under 60 when hours are included.",
      );
    const spools = l
      .all("Spools")
      .filter((r) =>
        [f.material, f.color].every(
          (v) => !v || word([r.name, r.color, r.material].join(" "), v),
        ),
      );
    const spool =
      pick("Spools", "spool", spools) ||
      ((f.material || f.color) && spools.length === 1 ? spools[0] : undefined);
    if (spool) f.spool = spool.id;
    const needSpool = () =>
      ask(
        "spool",
        "Which spool ID should I use? " +
          spools
            .slice(0, 4)
            .map((r) => r.name + " " + r.id)
            .join(", "),
      );
    const weight = Math.round(grams * 1000);
    if (task === "add_spool") {
      if (!f.material)
        return ask("material", "What material is the new spool?");
      if (!weight) return ask("grams", "What is the net weight in grams?");
      if (!amountDue)
        return ask("amount", "What did that spool cost in pesos?");
      const name = [f.color, f.material.toUpperCase()]
        .filter(Boolean)
        .join(" ");
      return review(
        [
          {
            ...newRow("Spools"),
            name,
            material: f.material.toUpperCase(),
            color: f.color || "",
            weight,
            amount: amountDue,
          },
        ],
        "Receive " + grams + " grams of " + name + ". This adds stock only.",
        [],
        money(amountDue),
      );
    }
    if (task === "adjust_stock") {
      if (!spool) return needSpool();
      if (!f.grams)
        return ask("grams", "What is the measured remaining weight in grams?");
      const delta = weight - l.stock(spool);
      if (!delta) return question("Stock already matches that measurement.");
      return review(
        [
          {
            ...newRow("Adjustments"),
            spool: spool.id,
            weight: delta,
            reason: f.reason || "Measured stock count",
          },
        ],
        "Set " + spool.name + " to " + grams + " grams.",
        [
          ["Previous", l.stock(spool) / 1000 + " g"],
          ["Movement", delta / 1000 + " g"],
        ],
      );
    }
    if (["log_usage", "prepare_job", "update_job"].includes(task)) {
      const existing = task === "prepare_job" ? undefined : pick("Jobs", "job");
      const printer =
        pick("Printers", "printer") || (existing && l.find(existing.printer));
      const batch: Row[] = [];
      let job = existing;
      if (/failed|failure/.test(q)) f.status = "failed";
      else if (/completed?|finished/.test(q)) f.status = "completed";
      else if (/start|printing now/.test(q)) f.status = "printing";
      if (task !== "log_usage") {
        if (task === "update_job" && !existing)
          return ask("job", "What is the print job ID?");
        if (
          existing &&
          ["Failed", "Cancelled", "Completed"].includes(existing.status)
        )
          return question(
            "That attempt is closed. Queue a separate job to preserve its history.",
          );
        if (task === "prepare_job" && !order)
          return ask("order", "Which order ID should I queue?");
        if (!printer)
          return ask(
            "printer",
            "Which printer ID should I use? " +
              l
                .all("Printers")
                .map((p) => p.id + " " + p.name)
                .join(", "),
          );
        if (printer.status === "Retired")
          return ask("printer", "Please choose an active printer.");
        const status =
          f.status === "failed"
            ? "Failed"
            : f.status === "completed"
              ? "Completed"
              : f.status === "printing"
                ? "Printing"
                : existing?.status || (f.date ? "Scheduled" : "Queued");
        if (status === "Failed" && !f.reason)
          return ask("reason", "Why did the print fail?");
        if (status === "Scheduled" && !f.time)
          return ask("time", "What time should it start?");
        if ((status === "Completed" || status === "Failed") && date > now)
          return ask("date", "When was the attempt finished?");
        job = {
          ...(existing || newRow("Jobs")),
          name: existing?.name || order!.name,
          sale: existing?.sale || order?.id || "",
          printer: printer.id,
          status,
          ...((f.date || f.time) && !["Failed", "Completed"].includes(status)
            ? { scheduled: date + "T" + time(f.time || "00:00") }
            : {}),
          ...(f.hours || f.minutes ? { hours, minutes } : {}),
          ...(status === "Failed" ? { failure: f.reason! } : {}),
          ...(["Completed", "Failed"].includes(status)
            ? { completed: date }
            : {}),
        };
        batch.push(job);
      }
      if (!job) return ask("job", "Which print job used this material?");
      if (task === "log_usage" || f.grams) {
        if (!weight) return ask("grams", "How many grams were consumed?");
        if (!spool) return needSpool();
        if (weight > l.stock(spool))
          return ask(
            "grams",
            "Only " +
              l.stock(spool) / 1000 +
              " grams remain on " +
              spool.id +
              ". Please check consumption.",
          );
        batch.push({
          ...newRow("Usage"),
          job: job.id,
          spool: spool.id,
          [job.status === "Failed" ? "waste" : "part"]: weight,
        });
      }
      return review(
        batch,
        job.name +
          " · " +
          job.status +
          ". " +
          (weight ? "Use " + grams + " grams from " + spool?.name + ". " : "") +
          "No printer commands will run.",
      );
    }
    if (!sale) return;
    if (!cfg) return question("Please check pricing settings in Studio.");
    const item = pick(
      "Products",
      "item",
      l.all("Products").filter((p) => p.status !== "Archived"),
    );
    const match = q.match(
      /\b(\d+)\s+([a-z][a-z ]*?)(?= in | using | with | for | at | each|[,.]|$)/,
    );
    if (
      match &&
      !/^(?:g\b|grams?|h\b|hours?|minutes?|pesos?|percent|kg|php)/.test(
        match[2],
      ) &&
      !/^(?:change|make that|actually)/.test(q)
    ) {
      f.quantity ??= match[1];
      f.item ??= match[2];
    }

    const quantity = number.parse(f.quantity || "1");
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 1000000)
      throw Error("Please give a positive whole quantity.");
    if (!f.item && !grams && !w.calculated)
      return ask("item", "What are we making, Jay? Include the quantity.");
    let zeroBasis = false;
    let cost = 0,
      unit = f.unitPrice ? amount(f.unitPrice) : item?.amount || 0;
    const detail: [string, string][] = [];
    if (w.calculated || grams) {
      if (!grams) return ask("grams", "How many grams does each unit use?");
      if (!(hours || minutes))
        return ask("hours", "How long does one unit take to print?");
      if (!spool && !f.kgPrice) return needSpool();
      if (f.pack && quantity > 1 && w.perOrder === undefined)
        return ask(
          "pack",
          "Is packaging " +
            money(amount(f.pack)) +
            " per unit or for the whole order?",
        );
      const printer = pick("Printers", "printer");
      const p = {
        ...initial,
        ...Object.fromEntries(
          Object.keys(defaults).map((k) => [k, num(cfg, k)]),
        ),
        ...(printer
          ? {
              basis: num(printer, "basis") / 100,
              life: num(printer, "life"),
              watts: num(printer, "watts"),
              reserve: num(printer, "reserve") / 100,
            }
          : {}),
        grams,
        hours,
        minutes,
        quantity,
        kgPrice: f.kgPrice
          ? amount(f.kgPrice) / 100
          : Math.round((1e6 * spool!.amount) / spool!.weight) / 100,
        margin: number.parse(
          f.margin || prefs.preferredMargin || String(cfg.margin),
        ),
        design: amount(f.design || "0") / 100,
        finish: f.finish ? amount(f.finish) / 100 : initial.finish,
        pack: w.perOrder ? 0 : amount(f.pack || "0") / 100,
        overhead: w.perOrder ? amount(f.pack || "0") / 100 : 0,
      };
      if (!p.kgPrice || p.margin >= 100)
        throw Error("Check the filament price and use a margin below 100%.");
      const calc = calculate(p);
      zeroBasis = !p.basis;
      cost = calc.cost;
      unit = f.unitPrice ? amount(f.unitPrice) : calc.unit;
      detail.push(
        ["Material source", f.kgPrice ? "Custom price" : spool!.id],
        ["Price / kg", money(Math.round(p.kgPrice * 100))],
        ["Machine rates", printer?.name || "Studio defaults"],
        ["Material", money(calc.material)],
        ["Electricity", money(calc.electricity)],
        ["Machine", money(calc.depreciation + calc.maintenance)],
        ["Risk allowance", money(calc.allowance)],
        ["Design", money(amount(f.design || "0"))],
        ["Finishing / unit", money(Math.round(p.finish * 100))],
        [
          "Packaging" + (w.perOrder ? " / order" : " / unit"),
          money(amount(f.pack || "0")),
        ],
        ["Cost", money(cost)],
        ["Target margin", p.margin + "%"],
        ["Suggested unit price", money(calc.unit)],
      );
      const prices = Array.from(
        q.matchAll(/(?:php|₱|at |and )\s*(\d+(?:\.\d+)?)/g),
        (m) => amount(m[1]),
      );
      if (/compare/.test(q) && prices.length === 2 && prices.every(Boolean))
        return {
          heading: "Margin at two unit prices",
          body: prices
            .map(
              (v) =>
                money(v) +
                " each gives " +
                ((1 - cost / (quantity * v)) * 100).toFixed(1) +
                "%",
            )
            .join(". "),
          detail,
        };
    }
    if (!unit)
      return ask(
        "unitPrice",
        "What selling price per unit should I use, or would you like me to calculate it?",
      );
    const discount = amount(f.discount || "0"),
      total = quantity * unit - discount;
    if (!Number.isSafeInteger(total) || total <= 0 || total > 1e12)
      throw Error("Please check quantity, unit price and discount.");
    const label = item?.name || f.item || grams + " g custom print";
    const name = [label, f.color, f.material?.toUpperCase()]
      .filter(Boolean)
      .join(" ");
    const body =
      quantity +
      " × " +
      name +
      " at " +
      money(unit) +
      " each." +
      (cost
        ? " Production cost " +
          money(cost) +
          ". Margin " +
          (((total - cost) / total) * 100).toFixed(1) +
          "%." +
          (zeroBasis ? " Machine depreciation is zero." : "")
        : "");
    detail.push(
      ["Quantity", String(quantity)],
      ["Unit price", money(unit)],
      ["Discount", money(discount)],
    );
    if (task === "price")
      return {
        heading,
        value: money(total),
        body: body + " I can prepare an order or quotation from this estimate.",
        detail,
      };
    if (!customer && !f.customer)
      return ask(
        "customer",
        "Who is this " +
          (task === "prepare_order" ? "order" : "quotation") +
          " for? " +
          body,
      );
    const batch: Row[] = [];
    if (!customer) {
      customer = { ...newRow("Customers"), name: f.customer! };
      batch.push(customer);
    }
    const record = {
      ...newRow(task === "prepare_order" ? "Orders" : "Quotes"),
      customer: customer.id,
      name,
      discount,
      due: f.due ? day(f.due, now) : "",
      notes: f.notes || "",
    };
    batch.push(record, {
      ...newRow("Lines"),
      [task === "prepare_order" ? "sale" : "quote"]: record.id,
      name,
      quantity,
      amount: unit,
      estimated: cost ? Math.round(cost / quantity) : num(item, "estimated"),
      grams,
      hours: hours + minutes / 60,
      ...(item ? { product: item.id } : {}),
    });
    return review(
      batch,
      (batch.length === 3 ? "Create customer " : "For ") +
        customer.name +
        ". " +
        body,
      detail,
      money(total),
    );
  } catch (e) {
    return question(
      e instanceof z.ZodError
        ? "Please check the supplied details and numbers."
        : e instanceof Error
          ? e.message
          : "Please check the details and try again.",
    );
  }
}
