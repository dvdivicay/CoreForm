import { expect, test } from "vitest";
import { propose } from "./operations";
import { fresh, settings, machine } from "./schema";
import { money, type Row } from "./domain";
import type { SessionWork } from "./intent";
const customer = {
  ...fresh("Customers"),
  id: "CU-101",
  name: "Taylor",
  rev: 1,
};
const base: Row[] = [
  settings(),
  { ...machine(), status: "Operational" },
  customer,
  {
    ...fresh("Orders"),
    id: "ORD-100",
    customer: customer.id,
    name: "Fixture",
    status: "Confirmed",
  },
  {
    ...fresh("Lines"),
    id: "L-100",
    sale: "ORD-100",
    amount: 45000,
    quantity: 2,
  },
  {
    ...fresh("Spools"),
    id: "SPL-101",
    material: "PETG",
    color: "black",
    name: "Demo spool",
    weight: 1000000,
    amount: 75000,
  },
  {
    ...fresh("Jobs"),
    id: "JOB-100",
    printer: "MCH-001",
    name: "Trial",
    sale: "ORD-100",
    status: "Printing",
    hourly: 500,
    rev: 1,
  },
  { ...fresh("Financing"), id: "FIN-101", name: "Demo Plan", amount: 500000 },
  {
    ...fresh("Installments"),
    id: "INST-101",
    account: "FIN-101",
    due: "2030-01-22",
    amount: 50000,
    rev: 1,
  },
];
function conversation(rows = base) {
  const memory: SessionWork = {};
  return (q: string) =>
    propose(rows, q, memory, undefined, {}, "", "2030-01-15");
}
test("price, correct grams, change margin, add design, compare and convert", () => {
  const ask = conversation();
  const initial = ask(
    "Calculate a price for a 200 gram black PETG model taking five hours",
  );
  expect(initial?.detail).toContainEqual(["Material", money(15000)]);
  expect(ask("Actually make that 250 grams")?.detail).toContainEqual([
    "Material",
    money(18750),
  ]);
  expect(ask("Change it to 45%")?.detail).toContainEqual([
    "Target margin",
    "45%",
  ]);
  expect(ask("Add a design fee of 150 pesos")?.detail).toContainEqual([
    "Design",
    money(15000),
  ]);
  expect(ask("Compare margin at PHP 500 and PHP 600")?.body).toContain(
    "each gives",
  );
  const draft = ask("Save that as an order for Taylor");
  expect(draft?.batch?.[0]).toMatchObject({
    kind: "Orders",
    customer: customer.id,
  });
  expect(draft?.batch?.[1]).toMatchObject({
    grams: 250,
    hours: 5,
    sale: draft?.batch?.[0].id,
  });
  expect(ask("yes")?.batch).toBeUndefined();
  expect(ask("cancel")?.heading).toBe("Cancelled");
  expect(ask("resume")?.batch).toBeUndefined();
});
test("new order, clarification, cost, scope, undo and discount", () => {
  const ask = conversation();
  expect(
    ask("Add an order for Taylor. He ordered two laptop stands in black PETG.")
      ?.body,
  ).toMatch(/selling price/);
  const result = ask(
    "Calculate it. Each stand uses 180 grams and takes six hours.",
  );
  expect(result?.batch?.[1]).toMatchObject({
    quantity: 2,
    grams: 180,
    hours: 6,
  });
  expect(ask("Include PHP 100 for packaging")?.body).toContain("whole order");
  expect(ask("for the whole order")?.detail).toContainEqual([
    "Packaging / order",
    money(10000),
  ]);
  expect(ask("Apply a discount of PHP 30")?.batch?.[0].discount).toBe(3000);
  expect(ask("undo")?.batch?.[0].discount).toBe(0);
});
test("literal grounded model slots can plan a new linked customer and order", () => {
  const result = propose(
    base,
    "Avery needs 3 mounts at 120 each",
    {},
    {
      task: "prepare_order",
      fields: [
        { key: "customer", value: "Avery" },
        { key: "item", value: "mounts" },
        { key: "quantity", value: "3" },
        { key: "unitPrice", value: "120" },
      ],
    },
  );
  expect(result?.batch?.map((x) => x.kind)).toEqual([
    "Customers",
    "Orders",
    "Lines",
  ]);
  expect(result?.batch?.[1].customer).toBe(result?.batch?.[0].id);
  expect(
    propose(
      base,
      "Hi",
      {},
      { task: "prepare_payment", fields: [{ key: "amount", value: "500" }] },
    )?.batch,
  ).toBeUndefined();
  expect(propose(base, "Hi", {}, { task: "delete" })?.batch).toBeUndefined();
});
test("transactions match balances, method and duplicates", () => {
  const ask = conversation();
  const p = ask("Record a PHP 500 down payment from Taylor through GCash");
  expect(p?.batch?.[0]).toMatchObject({
    amount: 50000,
    type: "Deposit",
    sale: "ORD-100",
    method: "GCash",
  });
  expect(
    ask("Record PHP 950 payment from Taylor via cash")?.batch,
  ).toBeUndefined();
  expect(
    ask("Taylor paid the remaining balance via cash")?.batch?.[0].amount,
  ).toBe(90000);
  expect(ask("Record a PHP 500 payment from Taylor")?.batch).toBeUndefined();
  expect(ask("Cash")?.batch?.[0].method).toBe("Cash");
  expect(
    conversation([...base, ...p!.batch!])(
      "Record a PHP 500 payment from Taylor through GCash",
    )?.batch,
  ).toBeUndefined();
  expect(
    ask("Record a payment for the Demo Plan installment PHP 500 through GCash")
      ?.batch?.[0],
  ).toMatchObject({ id: "INST-101", paid: "2030-01-15" });
});
test("expense details survive the payment method question", () => {
  const ask = conversation();
  expect(
    ask("Add an expense of PHP 699 for black PLA filament")?.body,
  ).toContain("method");
  expect(ask("GCash")?.batch?.[0]).toMatchObject({
    amount: 69900,
    method: "GCash",
    category: "Filament",
    type: "Inventory",
  });
  expect(
    ask("Record PHP 150 for packaging supplies in cash")?.batch?.[0],
  ).toMatchObject({ amount: 15000, category: "Packaging" });
});
test("inventory uses fixed scale and fails safely", () => {
  const ask = conversation();
  expect(
    ask("Add a new one-kilogram spool of black PETG that cost PHP 699")
      ?.batch?.[0],
  ).toMatchObject({ weight: 1000000, amount: 69900 });
  expect(
    ask("Adjust remaining black PETG stock to 350 grams")?.batch?.[0],
  ).toMatchObject({ weight: -650000, spool: "SPL-101" });
  expect(
    ask("Record 150 grams of filament consumption PETG for JOB-100")
      ?.batch?.[0],
  ).toMatchObject({ weight: 150000, amount: 11250 });
  expect(
    ask("Record consumption of 1500 grams PETG for JOB-100")?.batch,
  ).toBeUndefined();
  expect(ask("What is my inventory value")?.value).toBe(money(75000));
});
test("job scheduling and failed attempt with waste are separate reviewed batches", () => {
  const ask = conversation();
  const job = ask(
    "Queue Taylor's order for printing on MCH-001 tomorrow at 3 pm",
  );
  expect(job?.batch?.[0]).toMatchObject({
    printer: "MCH-001",
    status: "Scheduled",
    scheduled: "2030-01-16T15:00",
  });
  const failure = ask(
    "Record a failed print JOB-100 that consumed 80 grams of PETG because of warping",
  );
  expect(failure?.batch?.[0]).toMatchObject({
    id: "JOB-100",
    failure: "warping",
    status: "Failed",
    hourly: 500,
  });
  expect(failure?.batch?.[1]).toMatchObject({
    job: "JOB-100",
    waste: 80000,
    amount: 6000,
  });
});
test("ambiguous names and invalid values fail closed", () => {
  const rows = [...base, { ...customer, id: "CU-102" }],
    before = structuredClone(rows);
  expect(
    conversation(rows)("Record a PHP 500 payment from Taylor through cash")
      ?.batch,
  ).toBeUndefined();
  expect(
    conversation()("Record PHP -10 for packaging via cash")?.batch,
  ).toBeUndefined();
  expect(
    conversation()("Record PHP 10 for packaging in cash on 2030-02-31")?.batch,
  ).toBeUndefined();
  expect(
    conversation()("Calculate a 100 gram PETG model 4 hours margin 105%")
      ?.value,
  ).toBeUndefined();
  expect(rows).toEqual(before);
});

test("model supplied text cannot invent a payment or trim a numeric field", () => {
  for (const [q, value] of [
    ["Taylor 1500 cash", "500"],
    ["Taylor through cash", "100"],
  ]) {
    const result = propose(
      base,
      q,
      {},
      { task: "prepare_payment", fields: [{ key: "amount", value }] },
    );
    expect(result?.batch).toBeUndefined();
  }
});
test("record lookup and preferences are read-only inputs", () => {
  const original = structuredClone(base);
  expect(propose(base, "What does Taylor owe?", {})?.value).toBe(money(90000));
  expect(propose(base, "Add customer Morgan", {})?.batch?.[0]?.kind).toBe(
    "Customers",
  );
  expect(
    propose(base, "Update Taylor phone 09123456789", {})?.batch?.[0],
  ).toMatchObject({ id: "CU-101", phone: "09123456789" });
  expect(
    propose(base, "Calculate a 150 gram print taking 4 hours", {}, undefined, {
      preferredMargin: "45",
      preferredMaterial: "PETG",
    })?.detail,
  ).toContainEqual(["Target margin", "45%"]);
  expect(
    propose(base, "Record PHP 10 for packaging via GCash", {}, undefined, {
      preferredMethod: "Cash",
    })?.batch?.[0]?.method,
  ).toBe("GCash");
  expect(base).toEqual(original);
});
test("customer clarification keeps order and payment intent", () => {
  const ask = conversation([...base, { ...customer, id: "CU-202" }]);
  expect(
    ask("Record a PHP 100 payment for Taylor via GCash")?.batch,
  ).toBeUndefined();
  expect(ask("CU-101")?.batch?.[0]).toMatchObject({
    amount: 10000,
    sale: "ORD-100",
    method: "GCash",
  });
});
