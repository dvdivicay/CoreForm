import { references, financingReference, sampleChecks } from "./reconciliation";
import Decimal from "decimal.js";
import { schedule } from "./schedule";
import type { Workbook, Worksheet } from "exceljs";
import { type Row, ledger, num, today } from "./domain";
import { fresh, prepare, links } from "./schema";
export const sheets = [
  "START HERE",
  "Dashboard",
  "Startup Capital",
  "Expenses",
  "Orders",
  "Pricing Calculator",
  "Filament Inventory",
  "Print Jobs",
  "Cash Flow",
  "Products",
  "Customers",
  "Timeline",
  "Lists",
  "Material Consumption",
  "Payments",
  "Order Items",
  "Machine Register",
  "Stock Adjustments",
  "Maintenance Log",
];
export const mapping: Record<string, [string, number, string, string]> = {
  Customers: ["Customers", 5, "Customer ID", "id name phone email _ address"],
  Products: [
    "Products",
    5,
    "Product ID",
    "id name category material color grams# hours# _ _ amount$",
  ],
  Expenses: [
    "Expenses",
    5,
    "Expense ID",
    "date id category name supplier amount$ method credit _ reference _ notes _ _ _ _ _ paid",
  ],
  "Machine Register": [
    "Printers",
    1,
    "Machine ID",
    "id name purchased basis$ life# reserve$ watts# status notes",
  ],
  "Filament Inventory": [
    "Spools",
    5,
    "Filament ID",
    "id material brand color weight@ amount$ _ _ _ _ _ _ _ supplier date storage _ threshold@",
  ],
  Orders: [
    "Orders",
    5,
    "Order ID",
    "id date _ _ name category material color grams# hours# quantity# price$ _ _ _ _ _ status _ delivered",
  ],
  "Order Items": [
    "Lines",
    1,
    "Item ID",
    "id sale product name quantity# amount$",
  ],
  Payments: [
    "Payments",
    1,
    "Payment ID",
    "id sale date type amount$ method reference _ _ notes",
  ],
  "Print Jobs": [
    "Jobs",
    5,
    "Job ID",
    "id sale _ _ _ _ _ estimate# hours# started completed printer status _ failure _ retry inspection notes",
  ],
  "Material Consumption": [
    "Usage",
    1,
    "Usage ID",
    "id job spool part@ waste@ rate#",
  ],
  "Stock Adjustments": [
    "Adjustments",
    1,
    "Adjustment ID",
    "id date spool weight@ reason",
  ],
  "Maintenance Log": [
    "Service",
    1,
    "Maintenance ID",
    "id printer date meter# name _ expense notes",
  ],
  Timeline: [
    "Milestones",
    8,
    "Task ID",
    "id phase name category date due priority status progress# _ _ _ notes",
  ],
};
function date(v: unknown) {
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  if (typeof v === "number")
    return new Date((v - 25569) * 86400000).toISOString().slice(0, 10);
  if (!/^\d{4}-\d\d-\d\d$/.test(String(v)))
    throw Error("Expected Excel or ISO date");
  const iso = String(v);
  if (
    !Number.isFinite(Date.parse(iso)) ||
    new Date(iso).toISOString().slice(0, 10) !== iso
  )
    throw Error("Invalid calendar date");
  return iso;
}
function read(s: Worksheet, n: number, j: number) {
  const cell = s.getRow(n).getCell(j);
  if (cell.formula || cell.type === 6) return null;
  return cell.value;
}
export function optionalPlans(book: Workbook, existing: Row[]) {
  const startup = book.getWorksheet("Startup Capital")!,
    pricing = book.getWorksheet("Pricing Calculator")!,
    lists = book.getWorksheet("Lists")!;
  const config = existing.find((r) => r.id === "business");
  const plans: Record<string, Row[]> = {};
  const b = (n: number) => read(startup, n, 2);
  const amount = (v: unknown) => Math.round(Number(v) * 100);
  if (
    b(6) &&
    !existing.some((r) => r.kind === "Capital" && r.type === "Opening")
  )
    plans["Opening cash at import date"] = [
      {
        ...fresh("Capital"),
        id: "V2-opening",
        type: "Opening",
        amount: amount(b(6)),
        source: "Startup Capital B6",
      },
    ];
  if (b(10) && b(11) && b(16) && !existing.some((r) => r.id === "V2-plan")) {
    const r = {
      ...fresh("Financing"),
      id: "V2-plan",
      source: "Startup Capital B9:B16",
      name: String(b(9)),
      amount: amount(b(10)) * Number(b(11)) + amount(b(13)),
      installment: amount(b(10)),
      count: Number(b(11)),
      due: date(b(16)),
      notes:
        "Total repayment only. Principal and interest split unknown. Verify due dates.",
    };
    plans["Unverified financing total and unpaid schedule"] = [
      r,
      ...(b(13) ? [] : schedule(r)),
    ];
  }
  if (config && read(pricing, 28, 11)) {
    const next = {
      ...config,
      source: "Pricing Calculator K25:K33",
      target: amount(b(18)),
      protected: amount(b(7)),
      rate: Number(read(pricing, 25, 11)),
      watts: Number(read(pricing, 26, 11)),
      life: Number(read(pricing, 28, 11)),
      reserve: Number(read(pricing, 29, 11)),
      risk: Number(read(pricing, 33, 11)) * 100,
      minimum: Number(read(pricing, 30, 3)),
      step: Number(read(pricing, 31, 3)),
    };
    const items: Row[] = [next];
    for (let i = 7; i <= 11; i++) {
      const id = "V2-preset-" + i;
      if (!existing.some((a) => a.id === id))
        items.push({
          ...fresh("Presets"),
          id,
          name: String(read(lists, i - 5, 24)),
          margin: Math.round(Number(read(pricing, i, 11)) * 100),
          risk: Math.round(Number(read(pricing, i, 12)) * 100),
          finish: Number(read(pricing, i, 13)),
          fee: Number(read(pricing, i, 14)),
          source: "Pricing Calculator " + i,
        });
    }
    plans["Replace current shop defaults, target and reserve and add presets"] =
      items;
  }
  return plans;
}
export function inspect(book: Workbook, existing: Row[], demo = false) {
  if (!sheets.every((k) => book.getWorksheet(k)))
    throw Error("Expected all 19 CoreForm V2 sheets");
  const refs = financingReference(book);
  const itemCounts = new Map<string, number>();
  const items = book.getWorksheet("Order Items")!;
  for (let i = 2; i <= items.rowCount; i++) {
    const order = String(read(items, i, 2) ?? "").trim();
    if (order) itemCounts.set(order, (itemCounts.get(order) || 0) + 1);
  }
  const batch: Row[] = [],
    issues: string[] = [],
    skipped: string[] = [];
  const ids = new Set(existing.map((r) => r.id));
  for (const [title, [kind, h, header, layout]] of Object.entries(mapping)) {
    const s = book.getWorksheet(title)!,
      cols = layout.split(" "),
      index = cols.indexOf("id") + 1;
    if (read(s, h, index) !== header)
      throw Error("Unexpected header in " + title);
    const counts = new Map<string, number>();
    for (let i = h + 1; i <= s.rowCount; i++) {
      const id = String(read(s, i, index) ?? "").trim();
      if (id) counts.set(id, (counts.get(id) || 0) + 1);
    }
    for (let i = h + 1; i <= s.rowCount; i++) {
      const raw = read(s, i, index);
      if (!raw) continue;
      if (kind === "Printers" && existing.some((a) => a.id === String(raw))) {
        issues.push(
          title + "!" + i + " · Existing printer. Verify settings manually.",
        );
        continue;
      }
      const r = {
        ...fresh(kind),
        id: String(raw).trim(),
        source: title + "!" + i,
      } as Row;
      const get = (j: number) => read(s, i, j);
      const flagged = Array.from(
        { length: kind === "Spools" ? 20 : s.columnCount },
        (_, j) => get(j + 1),
      );
      if (
        !demo &&
        flagged.some((x) => typeof x === "string" && /\bDEMO\b/i.test(x))
      ) {
        skipped.push(r.source as string);
        continue;
      }
      refs.push(...references(book, title, kind, i, r.id));
      try {
        if (!r.id || counts.get(r.id) !== 1)
          throw Error("Missing or repeated source ID");
        if (ids.has(r.id)) throw Error("Duplicate ID");
        cols.forEach((t, j) => {
          if (t === "_" || t === "id") return;
          const v = get(j + 1),
            k = t.replace(/[$#@]/, "");
          if (v == null || v === "") return;
          if (
            [
              "date",
              "due",
              "paid",
              "purchased",
              "started",
              "completed",
              "delivered",
            ].includes(k)
          )
            r[k] = date(v);
          else if (k !== t) {
            const rawNumber = String(v)
              .trim()
              .replace(t.includes("$") ? /^(?:PHP|₱)\s*/i : /^$/, "");
            if (
              typeof v !== "number" &&
              !/^[+-]?(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d+)?$/.test(rawNumber)
            )
              throw Error("Invalid " + k);
            const value = new Decimal(rawNumber.replaceAll(",", ""));
            const scale = t.includes("@") ? 1000 : t.includes("$") ? 100 : 1;
            const parsed =
              scale === 1
                ? value.toNumber()
                : value.mul(scale).round().toNumber();
            if (
              !Number.isFinite(parsed) ||
              Math.abs(parsed) > Number.MAX_SAFE_INTEGER
            )
              throw Error("Invalid " + k);
            r[k] = parsed;
          } else r[k] = String(v).trim();
        });
        if (
          cols.includes("date") &&
          !get(cols.indexOf("date") + 1) &&
          !["Spools", "Milestones"].includes(kind)
        )
          throw Error("Missing date");
        if (
          kind === "Lines" &&
          (!get(5) || existing.some((o) => o.id === r.sale))
        )
          throw Error(
            "Missing quantity or existing order. Verify lines manually.",
          );
        if (kind === "Expenses") {
          if (r.paid && r.paid < r.date)
            throw Error("Paid before transaction date. Verify dates.");
          if (/\bsample\b/i.test(r.name))
            throw Error("Sample description. Verify before posting.");
          r.type =
            (
              {
                Filament: "Inventory",
                Tools: "Equipment",
                Electricity: "Electricity allocation",
                "Financing Installments": "Financing principal",
              } as Record<string, string>
            )[r.category] || "Operating";
          if (!r.paid && r.credit === "Cash") r.paid = r.date;
        }
        if (kind === "Spools" && /planned/i.test(String(get(20))))
          throw Error("Planned stock. Verify physical weight.");
        if (kind === "Spools")
          r.name = [r.brand, r.material, r.color].join(" ");
        if (kind === "Milestones")
          r.progress = Math.round(num(r, "progress") * 100);
        if (
          kind === "Customers" &&
          [...existing, ...batch].some(
            (a) =>
              a.kind === "Customers" &&
              a.name.trim().toLowerCase() === r.name?.trim().toLowerCase(),
          )
        )
          throw Error("Duplicate customer name");
        if (kind === "Orders") {
          r.customer = String(get(43) || "");
          if (get(11) == null) r.quantity = 0;
          if (!get(18)) throw Error("Missing order status");
          if (["Completed", "Delivered"].includes(r.status)) {
            r.earned = date(
              get(34) || (r.status === "Delivered" ? get(20) : null),
            );
            if (r.earned < r.date || r.earned > today())
              throw Error("Invalid recognition date");
          }
          r.direct = [35, 36, 37, 38, 39].reduce(
            (a, j) => a + Math.round(Number(get(j) || 0) * 100),
            0,
          );
        }
        const current = [...existing, ...batch];
        if (kind === "Jobs") {
          r.name = r.id;
          r.date = String(r.completed || r.started || "");
          if (!r.date) throw Error("Missing job date");
          r.printer =
            current.find((a) => a.kind === "Printers" && a.name === r.printer)
              ?.id || r.printer;
        }
        for (const [k, module] of Object.entries(links))
          if (r[k] && !current.some((a) => a.kind === module && a.id === r[k]))
            throw Error("Unresolved " + k);
        if (kind === "Payments") {
          if (
            !["Deposit", "Upfront", "Balance", "Partial", "Refund"].includes(
              String(get(4)),
            ) ||
            !r.method ||
            !(r.amount > 0)
          )
            throw Error("Invalid payment type, method or amount");
          if (r.date < ledger(current).find(r.sale).date || r.date > today())
            throw Error("Invalid payment date");
        }
        prepare(r, current);
        if (kind === "Jobs" && get(28) != null) {
          r.hourly = Number(get(28)) * 100;
          r.running = Math.round(num(r, "hourly") * num(r, "hours"));
        }
        if (kind === "Usage") {
          r.date = ledger(current).find(r.job).date;
          if (r.rate) r.amount = Math.round((num(r, "rate") * r.weight) / 10);
        }
        ids.add(r.id);
        batch.push(r);
      } catch (e) {
        issues.push(r.source + " · " + String(e));
      }
    }
  }
  for (const o of batch.filter((r) => r.kind === "Orders")) {
    if (!batch.some((r) => r.kind === "Lines" && r.sale === o.id)) {
      if (
        !itemCounts.has(o.id) &&
        Number.isInteger(o.quantity) &&
        o.quantity > 0 &&
        o.price != null &&
        Number(o.price) >= 0 &&
        !ids.has(o.id + "-item")
      )
        batch.push({
          ...fresh("Lines"),
          id: o.id + "-item",
          sale: o.id,
          source: o.source + " K:L",
          date: o.date,
          name: o.name,
          quantity: o.quantity,
          amount: num(o, "price"),
        });
      else issues.push(o.id + " · Missing order lines");
    }
  }
  const rejected = new Set<string>();
  for (const order of batch.filter((r) => r.kind === "Orders")) {
    const n = batch.filter(
      (r) => r.kind === "Lines" && r.sale === order.id,
    ).length;
    if (n !== (itemCounts.get(order.id) || 1)) {
      rejected.add(order.id);
      issues.push(order.source + " · Incomplete order. Linked rows excluded.");
    }
  }
  const accepted = batch.filter((r) => {
    if (rejected.has(r.id)) return false;
    if (!Object.keys(links).some((k) => rejected.has(String(r[k] ?? ""))))
      return true;
    rejected.add(r.id);
    issues.push(r.source + " · Linked to incomplete order");
    return false;
  });
  return {
    batch: accepted,
    issues,
    skipped,
    refs,
    samples: sampleChecks(book),
    plans: optionalPlans(book, existing),
  };
}
