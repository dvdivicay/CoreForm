import { test, expect } from "vitest";
import { answer, signals, classify, prompts } from "./assistantTools";
import { money, type Row } from "./domain";
import { fresh } from "./schema";
const fixtures = (
  rows: (Record<string, string | number> & { kind: string })[],
) => rows.map((r) => ({ ...fresh(r.kind), ...r }));
const now = "2026-03-03";
const records = fixtures([
  { kind: "Orders", id: "A", status: "Completed", earned: now, direct: 1300 },
  { kind: "Products", id: "P", name: "Fixture", amount: 5000 },
  { kind: "Lines", sale: "A", quantity: 2, amount: 5000, product: "P" },
  { kind: "Payments", sale: "A", date: now, amount: 3000 },
  { kind: "Expenses", date: now, type: "Operating", amount: 900 },
  { kind: "Expenses", date: "2026-02-28", type: "Operating", amount: 300 },
  {
    kind: "Orders",
    id: "B",
    status: "Queued",
    due: "2026-03-02",
    name: "Second",
  },
  { kind: "Orders", id: "C", status: "Cancelled", due: "2026-03-01" },
  { kind: "Orders", id: "D", status: "Confirmed", due: now, name: "Third" },
]);
test("answers distinguish collections, recognized sales and operating profit", () => {
  const result = (key: string) => answer(records, key, "", "", now);
  expect(result("profit").value).toBe(money(7800));
  expect(result("revenue").value).toBe(money(10000));
  expect(result("revenue").body).toContain(money(3000));
  expect(result("balances").body).toContain(money(7000));
  expect(result("products").body).toContain("Fixture");
  expect(result("products").body).toContain(money(10000));
  expect(result("pending").value).toBe("2");
  expect(result("overdue").value).toBe("1");
  expect(result("overdue").body).toContain("Second");
});
test("usage respects Monday, reversals, future dates and stock units", () => {
  const rows = fixtures([
    { kind: "Spools", id: "S", name: "Test", weight: 100000, threshold: 50000 },
    { kind: "Usage", id: "U1", spool: "S", weight: 20000, date: "2026-03-01" },
    { kind: "Usage", id: "U2", spool: "S", weight: 30000, date: "2026-03-02" },
    { kind: "Usage", id: "U3", spool: "S", weight: 10000, date: now },
    {
      kind: "Adjustments",
      reverses: "U3",
      spool: "S",
      weight: 10000,
      date: now,
    },
    { kind: "Usage", id: "U4", weight: 50000, date: "2026-03-04" },
  ]);
  expect(answer(rows, "usage", "usage this week", "", now).value).toBe("30 g");
  expect(answer(rows, "stock", "", "", now).body).toContain("50 g");
  expect(signals(rows, now)).toContain("Check low stock before scheduling");
});
test("no tools write data or generate missing prices", () => {
  const snapshot = structuredClone(records);
  for (const q of Object.values(prompts).flat()) {
    const task = classify(q);
    expect(task, q).not.toBe("help");
    answer(records, task, q, "P", now);
  }
  expect(records).toEqual(snapshot);
  expect(
    answer([{ kind: "Products", id: "X" } as Row], "quote", "", "X", now).draft,
  ).toBeUndefined();
  expect(
    answer(records, "profit", "Profit last month", "", now).value,
  ).toBeUndefined();
  expect(classify("delete all data")).toBe("help");
  expect(classify("Which materials are low?")).toBe("stock");
});
test("hourly comparison requires two finished jobs per month", () => {
  const jobs = fixtures(
    [100, 100, 150, 150].map((running, i) => ({
      kind: "Jobs",
      id: "J" + i,
      date: i < 2 ? "2026-02-12" : now,
      status: "Completed",
      hours: 1,
      running,
    })),
  );
  expect(signals(jobs, now)).toContain("Review higher job costs per hour");
  expect(signals(jobs.slice(1), now)).not.toContain(
    "Review higher job costs per hour",
  );
});
