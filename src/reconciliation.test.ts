import { Workbook } from "exceljs";
import { expect, test } from "vitest";
import { inspect, mapping, sheets } from "./import";
import { reconcile, sampleChecks } from "./reconciliation";
import { ledger } from "./domain";

function sample() {
  const book = new Workbook();
  for (const title of sheets) book.addWorksheet(title);
  for (const [title, [, h, header, fields]] of Object.entries(mapping))
    book
      .getWorksheet(title)!
      .getRow(h)
      .getCell(fields.split(" ").indexOf("id") + 1).value = header;
  const customer = book.getWorksheet("Customers")!.getRow(6);
  customer.values = ["C1", "Synthetic buyer"];
  customer.getCell("J").value = { formula: "1+1", result: 15 };
  const order = book.getWorksheet("Orders")!.getRow(6);
  order.values = ["O1", "2020-01-02", "", "", "Project"];
  order.getCell("K").value = 2;
  order.getCell("L").value = 10;
  order.getCell("M").value = { formula: "K6*L6", result: 99 };
  order.getCell("Z").value = 20;
  order.getCell("R").value = "Completed";
  order.getCell("AH").value = "2020-01-04";
  order.getCell("AQ").value = "C1";
  book.getWorksheet("Payments")!.getRow(2).values = [
    "P1",
    "O1",
    "2020-01-03",
    "Deposit",
    5,
    "Cash",
    "",
    5,
  ];
  return book;
}
test("cached totals are comparison-only and existing records are counted once", () => {
  const b = sample();
  const a = inspect(b, []);
  expect(a.issues).toEqual([]);
  expect(ledger(a.batch).value(a.batch.find((r) => r.kind === "Orders")!)).toBe(
    2000,
  );
  const checks = reconcile(a.refs, [], a.batch);
  expect(
    checks.filter((x) => x.Status === "Review").map((x) => x.Metric),
  ).toEqual(["Order total"]);
  expect(checks.filter((x) => x.Status === "Match")).toHaveLength(3);
  const next = inspect(b, a.batch);
  expect(next.batch).toEqual([]);
  expect(reconcile(next.refs, a.batch, [])).toEqual(checks);
});
test("bad child lines quarantine the order and payment even with valid header pricing", () => {
  const b = sample();
  const lines = b.getWorksheet("Order Items")!;
  lines.state = "hidden";
  lines.getRow(2).values = ["I1", "O1", "", "Part", 1, 10];
  lines.getRow(3).values = ["I2", "O1", "missing", "Part", 1, 10];
  const result = inspect(b, []);
  expect(result.batch.map((r) => r.id)).toEqual(["C1"]);
  expect(result.issues.join()).toContain("Incomplete order");
  lines.getRow(2).getCell(1).value = null;
  expect(inspect(b, []).batch.map((r) => r.id)).toEqual(["C1"]);
});
test("item prices take precedence and missing references remain visible", () => {
  const b = sample();
  b.getWorksheet("Order Items")!.getRow(2).values = [
    "I1",
    "O1",
    "",
    "Part",
    3,
    10,
  ];
  b.getWorksheet("Orders")!.getCell("M6").value = null;
  const a = inspect(b, []);
  expect(a.batch.find((r) => r.kind === "Lines")?.quantity).toBe(3);
  expect(
    reconcile(a.refs, [], a.batch).find((x) => x.Metric === "Order total")
      ?.Status,
  ).toBe("No reference");
});
test.each(["2020-01-01", "2020-02-31", "2999-01-01"])(
  "rejects invalid payment date %s",
  (date) => {
    const b = sample();
    b.getWorksheet("Payments")!.getCell("C2").value = date;
    expect(inspect(b, []).batch.some((r) => r.kind === "Payments")).toBe(false);
  },
);
test("duplicate keys never select an arbitrary first record", () => {
  const b = sample();
  b.getWorksheet("Customers")!.getRow(7).values = ["C1", "Different buyer"];
  const a = inspect(b, []);
  expect(a.batch).toHaveLength(0);
  expect(
    reconcile(a.refs, [], a.batch).every((x) => x.Status === "Unresolved"),
  ).toBe(true);
});
test("financing, expense and milligram references use their original units", () => {
  const b = sample();
  const startup = b.getWorksheet("Startup Capital")!;
  startup.getCell("B9").value = "Synthetic lender";
  startup.getCell("B10").value = 100;
  startup.getCell("B11").value = 2;
  startup.getCell("B16").value = "2020-01-31";
  b.getWorksheet("Cash Flow")!.getCell("C50").value = 200;
  b.getWorksheet("Expenses")!.getRow(6).values = [
    "2020-01-02",
    "E1",
    "Tools",
    "Fixture",
    "",
    50,
  ];
  const spool = b.getWorksheet("Filament Inventory")!.getRow(6);
  spool.values = ["S1", "PLA", "Synthetic", "Red", 10.125, 50];
  spool.getCell("K").value = 10.125;
  const a = inspect(b, []);
  const rows = reconcile(
    a.refs,
    [],
    [...a.batch, ...Object.values(a.plans).flat()],
  );
  for (const metric of ["Stock", "Expense", "Financing balance"])
    expect(rows.find((r) => r.Metric === metric)?.Status).toBe("Match");
});
test("pricing comparison recomputes cost and target and reports missing inputs", () => {
  const b = sample();
  const p = b.getWorksheet("Pricing Calculator")!;
  const startup = b.getWorksheet("Startup Capital")!;
  startup.getCell("B10").value = 1000;
  startup.getCell("B11").value = 2;
  b.getWorksheet("Lists")!.getCell("X2").value = "Synthetic";
  const values = {
    K37: "Synthetic",
    L37: 100,
    M37: 1,
    N37: 2,
    O37: 100,
    K25: 10,
    K26: 100,
    K28: 2000,
    K29: 1,
    K7: 0.5,
    L7: 0,
    M7: 2,
    C25: 0,
    P37: 30,
    Q37: 60,
  };
  for (const [addr, value] of Object.entries(values))
    p.getCell(addr).value = value;
  expect(sampleChecks(b).map((r) => r.Status)).toEqual(["Match", "Match"]);
  p.getCell("M37").value = null;
  expect(sampleChecks(b).map((r) => r.Status)).toEqual([
    "Unresolved",
    "Unresolved",
  ]);
});

test("currency rounding is decimal and malformed amounts stay out", () => {
  const b = sample();
  b.getWorksheet("Payments")!.getCell("E2").value = "PHP 1,200.125";
  expect(inspect(b, []).batch.find((r) => r.kind === "Payments")?.amount).toBe(
    120013,
  );
  b.getWorksheet("Payments")!.getCell("E2").value = "₱2,50";
  expect(
    inspect(b, []).batch.find((r) => r.kind === "Payments"),
  ).toBeUndefined();
});
test("customer name collisions quarantine dependent orders", () => {
  const b = sample();
  const a = inspect(b, []);
  const c = a.batch.find((r) => r.kind === "Customers")!;
  const next = inspect(b, [{ ...c, id: "other", name: "  SYNTHETIC BUYER " }]);
  expect(next.batch).toEqual([]);
  expect(next.issues.join()).toContain("Duplicate customer name");
});
