import { schedule } from "./schedule";
import { fresh } from "./schema";
import { expect, test } from "vitest";
test("month-end installment dates stay anchored and reconcile", () => {
  const loan = {
    ...fresh("Financing"),
    amount: 30000,
    due: "2028-01-31",
    count: 3,
    installment: 10000,
  };
  expect(schedule(loan).map((i) => i.due)).toEqual([
    "2028-01-31",
    "2028-02-29",
    "2028-03-31",
  ]);
  expect(() => schedule({ ...loan, charges: 100 })).toThrow();
});
