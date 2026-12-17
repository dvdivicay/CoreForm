import { test, expect } from "vitest";
import { ledger } from "./domain";
import { fresh } from "./schema";
test("failed job cost includes consumption until reversed", () => {
  const spool = { ...fresh("Spools"), weight: 10000, amount: 800 };
  const order = fresh("Orders");
  const job = {
    ...fresh("Jobs"),
    sale: order.id,
    status: "Failed",
    running: 125,
  };
  const use = {
    ...fresh("Usage"),
    job: job.id,
    spool: spool.id,
    weight: 2500,
    amount: 200,
  };
  const records = [spool, order, job, use];
  expect(ledger(records).production(order)).toBe(325);
  const corrected = ledger([
    ...records,
    {
      ...fresh("Adjustments"),
      spool: spool.id,
      weight: 2500,
      reverses: use.id,
    },
  ]);
  expect(corrected.production(order)).toBe(125);
  expect(corrected.stock(spool)).toBe(10000);
});
