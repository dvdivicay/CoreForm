import type { Workbook } from "exceljs";
import Decimal from "decimal.js";
import { calculate, initial, type Row, ledger, sum, money } from "./domain";

type Metric =
  | "Order total"
  | "Earned revenue"
  | "Net payments"
  | "Expense"
  | "Receivable"
  | "Stock"
  | "Financing balance";
type Reference = {
  metric: Metric;
  source: string;
  id: string;
  value: number | null;
};
export type Comparison = {
  Metric: string;
  Source: string;
  ID: string;
  Workbook: string;
  Projected: string;
  Difference: string;
  Status: string;
};

const columns: Partial<Record<string, [Metric, string][]>> = {
  Orders: [
    ["Order total", "M"],
    ["Earned revenue", "Z"],
  ],
  Customers: [["Receivable", "J"]],
  Payments: [["Net payments", "H"]],
  Expenses: [["Expense", "F"]],
  Spools: [["Stock", "K"]],
};
function number(book: Workbook, sheet: string, address: string) {
  const cell = book.getWorksheet(sheet)!.getCell(address);
  const v = cell.type === 6 ? cell.result : cell.value;
  return typeof v === "number" && Number.isFinite(v) ? v : null;
}
export function references(
  book: Workbook,
  sheet: string,
  kind: string,
  row: number,
  id: string,
): Reference[] {
  return (columns[kind] || []).map(([metric, col]) => {
    const v = number(book, sheet, col + row);
    return {
      metric,
      id,
      source: sheet + "!" + col + row,
      value:
        v === null
          ? null
          : new Decimal(v)
              .mul(metric === "Stock" ? 1000 : 100)
              .round()
              .toNumber(),
    };
  });
}
function compare(
  metric: string,
  source: string,
  id: string,
  a: number | null,
  b: number | null,
): Comparison {
  const format = (n: number | null) =>
    n === null ? "—" : metric === "Stock" ? n / 1000 + " g" : money(n);
  return {
    Metric: metric,
    Source: source,
    ID: id,
    Workbook: format(a),
    Projected: format(b),
    Difference: format(a === null || b === null ? null : b - a),
    Status:
      b === null
        ? "Unresolved"
        : a === null
          ? "No reference"
          : a === b
            ? "Match"
            : "Review",
  };
}
export function reconcile(refs: Reference[], existing: Row[], batch: Row[]) {
  const records = new Map([...existing, ...batch].map((r) => [r.id, r]));
  const l = ledger([...records.values()]);
  const orders = l.all("Orders").filter(l.recognized);
  const readers: Record<Metric, [string, (r: Row) => number]> = {
    "Order total": ["Orders", l.value],
    "Earned revenue": ["Orders", (r) => (l.recognized(r) ? l.value(r) : 0)],
    "Net payments": ["Payments", l.net],
    Expense: ["Expenses", (r) => r.amount],
    Receivable: [
      "Customers",
      (r) =>
        sum(
          orders.filter((o) => o.customer === r.id),
          (o) => Math.max(0, l.balance(o)),
        ),
    ],
    Stock: ["Spools", l.stock],
    "Financing balance": ["Financing", l.financing],
  };
  const counts = new Map<string, number>();
  const key = (r: Reference) => r.metric + "|" + r.id;
  for (const ref of refs) counts.set(key(ref), (counts.get(key(ref)) || 0) + 1);
  return refs.map((ref) => {
    const [kind, read] = readers[ref.metric],
      r = records.get(ref.id);
    const value =
      r?.kind === kind && counts.get(key(ref)) === 1 ? read(r) : null;
    return compare(ref.metric, ref.source, ref.id, ref.value, value);
  });
}
export function financingReference(book: Workbook): Reference[] {
  const v = number(book, "Cash Flow", "C50");
  return v === null
    ? []
    : [
        {
          metric: "Financing balance",
          id: "V2-plan",
          source: "Cash Flow!C50",
          value: Math.round(v * 100),
        },
      ];
}

export function sampleChecks(book: Workbook) {
  const sheet = "Pricing Calculator";
  const price = book.getWorksheet(sheet)!;
  const checks: Comparison[] = [];
  const get = (addr: string) => {
    const cell = price.getCell(addr);
    if (
      cell.type === 6 ||
      typeof cell.value !== "number" ||
      !Number.isFinite(cell.value)
    )
      throw Error("Missing input");
    return cell.value;
  };
  const startup = (addr: string) => {
    const cell = book.getWorksheet("Startup Capital")!.getCell(addr);
    if (addr === "B13" && cell.value == null) return 0;
    if (typeof cell.value !== "number") throw Error("Missing financing input");
    return cell.value;
  };
  for (let i = 37; i <= 41; i++) {
    const name = price.getCell("K" + i).value;
    if (!name) continue;
    const index = [2, 3, 4, 5, 6].find(
      (n) => book.getWorksheet("Lists")!.getCell("X" + n).value === name,
    );
    let cost: number | null = null,
      target: number | null = null;
    try {
      if (!index) throw Error("Unknown preset");
      const row = index + 5;
      const result = calculate({
        ...initial,
        grams: get("L" + i),
        hours: get("M" + i),
        quantity: get("N" + i),
        kgPrice: get("O" + i),
        rate: get("K25"),
        watts: get("K26"),
        basis: startup("B10") * startup("B11") + startup("B13"),
        life: get("K28"),
        reserve: get("K29"),
        pack: price.getCell("C25").value === null ? 0 : get("C25"),
        risk: get("L" + row) * 100,
        finish: get("M" + row),
        margin: get("K" + row) * 100,
      });
      cost = result.cost;
      target = result.target;
    } catch {
      cost = null;
      target = null;
    }
    for (const [col, label, value] of [
      ["P", "Sample cost", cost],
      ["Q", "Before minimum and rounding", target],
    ] as const) {
      const v = number(book, sheet, col + i);
      checks.push(
        compare(
          label,
          sheet + "!" + col + i,
          String(name),
          v === null ? null : new Decimal(v).mul(100).round().toNumber(),
          value,
        ),
      );
    }
  }
  return checks;
}
