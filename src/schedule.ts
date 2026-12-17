import { type Row, num } from "./domain";
import { fresh } from "./schema";
export function schedule(r: Row) {
  const n = num(r, "count"),
    amount = num(r, "installment");
  if (!Number.isInteger(n) || n < 1 || n > 600 || !r.due || amount <= 0)
    throw Error("Enter count, first due date and installment");
  const total = r.amount + num(r, "charges");
  if (total !== amount * n)
    throw Error("Reconcile payment total before generating installments");
  const [year, month, day] = r.due.split("-").map(Number);
  return Array.from({ length: n }, (_, i) => {
    const last = new Date(Date.UTC(year, month + i, 0)).getUTCDate();
    const due = new Date(Date.UTC(year, month - 1 + i, Math.min(day, last)))
      .toISOString()
      .slice(0, 10);
    return {
      ...fresh("Installments"),
      id: r.id + "-due-" + (i + 1),
      account: r.id,
      due,
      amount,
      source: "Schedule " + (i + 1),
    };
  });
}
