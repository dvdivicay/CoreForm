import { test, expect } from "vitest";
import { calculate, initial, ledger, type Row } from "./domain";
test("V2 example 37 with isolated zero machine basis", () => {
  expect(
    calculate({
      ...initial,
      quantity: 10,
      grams: 10,
      kgPrice: 499,
      hours: 0.6,
      pack: 15,
    }),
  ).toMatchObject({
    material: 4990,
    electricity: 1350,
    maintenance: 1200,
    allowance: 754,
    cost: 33294,
    total: 60000,
  });
});
test("CAD, markup, risk, minimum, ceiling and invalid settings", () => {
  expect(
    calculate(
      { ...initial, finish: 0, design: 50, fee: 75, quantity: 3 },
      true,
    ),
  ).toMatchObject({ unit: 3500, total: 18000, cost: 5000, profit: 13000 });
  expect(
    calculate({ ...initial, finish: 0, design: 100, minimum: 0 }, false, true)
      .total,
  ).toBe(14000);
  expect(calculate({ ...initial, hours: 2, basis: 3000 }).depreciation).toBe(
    200,
  );
  for (const p of [
    { quantity: 0 },
    { life: 0 },
    { margin: 100 },
    { grams: -1 },
  ])
    expect(() => calculate({ ...initial, ...p })).toThrow();
});
test("payment timing, stock, refund, recognition and financing", () => {
  const date = "2026-01-01";
  const a = [
    { id: "o", kind: "Orders", status: "Printing" },
    { kind: "Lines", sale: "o", quantity: 2, amount: 500 },
    { kind: "Payments", sale: "o", amount: 700, date },
    { kind: "Expenses", amount: 200, type: "Inventory", date, paid: date },
    { kind: "Installments", paid: date, amount: 100, account: "f" },
    { kind: "Financing", id: "f", amount: 800 },
    { kind: "Spools", id: "s", weight: 1000, amount: 200 },
    { kind: "Usage", spool: "s", weight: 250 },
  ] as unknown as Row[];
  const l = ledger(a);
  expect(l.metrics(date, date)).toMatchObject({
    sales: 0,
    cash: 400,
    expenses: 0,
  });
  expect(l.stock(a[6])).toBe(750);
  expect(l.financing(a[5])).toBe(700);
  expect(l.payment(a[0])).toBe("Partially paid");
  Object.assign(a[0], { status: "Delivered", earned: date });
  a.push({ kind: "Payments", sale: "o", date, amount: 300 } as Row);
  expect(l.payment(a[0])).toBe("Fully paid");
  a.push({
    kind: "Payments",
    sale: "o",
    date,
    type: "Refund",
    amount: 150,
  } as Row);
  expect(l.balance(a[0])).toBe(150);
  expect(ledger(a).metrics(date, date)).toMatchObject({
    sales: 1000,
    cash: 550,
  });
});
