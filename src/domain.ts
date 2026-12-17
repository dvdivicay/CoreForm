import Decimal from "decimal.js";
import { z } from "zod";
export type Row = Record<string, string | number> & {
  id: string;
  kind: string;
  date: string;
  name: string;
  status: string;
  rev: number;
  amount: number;
  weight: number;
  quantity: number;
  customer: string;
  sale: string;
  quote: string;
  job: string;
  printer: string;
  spool: string;
  product: string;
  account: string;
  due: string;
  paid: string;
  earned: string;
  type: string;
  category: string;
  notes: string;
};
export const today = () =>
  new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Manila" });
export const id = (kind: string) =>
  kind.slice(0, 3).toUpperCase() +
  "-" +
  crypto.randomUUID().slice(0, 8).toUpperCase();
export const money = (n: number) =>
  new Intl.NumberFormat("en-PH", { currency: "PHP", style: "currency" }).format(
    n / 100,
  );
export const num = (r: Row, k: string) => Number(r?.[k] || 0);
export const sum = (a: Row[], f: (r: Row) => number) =>
  a.reduce((t, r) => t + f(r), 0);
export const defaults = {
  rate: 15,
  watts: 150,
  life: 3000,
  basis: 0,
  reserve: 2,
  risk: 10,
  margin: 40,
  minimum: 100,
  step: 5,
};
export const presets: Record<string, number[]> = {
  "Decorative products": [40, 10, 10, 0],
  "Personalized products": [45, 10, 15, 150],
  "Engineering components": [40, 15, 20, 300],
  "Custom prototypes": [45, 20, 30, 500],
  "Small-batch production": [30, 8, 5, 0],
};
export const initial = {
  ...defaults,
  quantity: 1,
  hours: 0,
  minutes: 0,
  grams: 0,
  support: 0,
  purge: 0,
  kgPrice: 0,
  design: 0,
  fee: 0,
  finish: 10,
  pack: 0,
  delivery: 0,
  post: 0,
  overhead: 0,
};
export function calculate(
  p: Record<string, number>,
  separate = false,
  markup = false,
  extra: { grams: number; kgPrice: number }[] = [],
) {
  z.record(z.string(), z.number().nonnegative().max(1e9)).parse(p);
  z.array(
    z.object({
      grams: z.number().nonnegative(),
      kgPrice: z.number().nonnegative(),
    }),
  ).parse(extra);
  if (
    !Number.isInteger(p.quantity) ||
    p.quantity < 1 ||
    !p.life ||
    (!markup && p.margin >= 100)
  )
    throw Error("Check quantity, lifetime and margin");
  const q = p.quantity,
    h = new Decimal(p.minutes).div(60).plus(p.hours).mul(q);
  const g = new Decimal(p.grams).plus(p.support).plus(p.purge);
  const material = extra
    .reduce(
      (s, r) => s.plus(new Decimal(r.grams).mul(r.kgPrice)),
      g.mul(p.kgPrice),
    )
    .mul(q)
    .div(1000);
  const electricity = h.mul(p.watts).mul(p.rate).div(1000);
  const depreciation = h.mul(p.basis).div(p.life),
    maintenance = h.mul(p.reserve);
  const base = material.plus(electricity).plus(depreciation).plus(maintenance);
  const allowance = base.mul(p.risk).div(100);
  const cost = base
    .plus(allowance)
    .plus(new Decimal(p.finish).plus(p.pack).plus(p.post).mul(q))
    .plus(p.delivery)
    .plus(p.overhead)
    .plus(p.design);
  const product = cost.minus(separate ? p.design : 0);
  const ratio = new Decimal(p.margin).div(100);
  const target = markup
    ? product.mul(ratio.plus(1))
    : product.div(new Decimal(1).minus(ratio));
  const step = p.step || 0.01,
    unit = Decimal.max(target, p.minimum).div(q).div(step).ceil().mul(step);
  const cents = (v: Decimal) => v.mul(100).round().toNumber();
  const total = cents(unit.mul(q).plus(separate ? p.fee : 0)),
    profit = total - cents(cost);
  if (!Number.isSafeInteger(total) || !Number.isSafeInteger(profit))
    throw Error("Estimate too large");
  const grams = extra.reduce((s, r) => s + r.grams, g.toNumber()) * q;
  return {
    material: cents(material),
    electricity: cents(electricity),
    depreciation: cents(depreciation),
    maintenance: cents(maintenance),
    allowance: cents(allowance),
    cost: cents(cost),
    target: cents(target),
    perUnit: cents(cost.div(q)),
    unit: cents(unit),
    total,
    profit,
    achieved: total ? profit / total : 0,
    markup: cents(cost) ? profit / cents(cost) : 0,
    perGram: grams ? cents(cost.div(grams)) : 0,
    perHour: h.gt(0) ? cents(cost.div(h)) : 0,
  };
}
export function ledger(rows: Row[]) {
  const all = (kind: string) => rows.filter((r) => r.kind === kind);
  const find = (id: string) => rows.find((r) => r.id === id)!;
  const linked = (r: Row) =>
    all("Lines").filter((l) => l.sale === r.id || l.quote === r.id);
  const value = (r: Row) =>
    sum(linked(r), (l) => l.quantity * l.amount) +
    num(r, "cad") +
    num(r, "delivery") +
    num(r, "finishing") -
    num(r, "discount");
  const net = (r: Row) => (r.type === "Refund" ? -r.amount : r.amount);
  const collected = (r: Row) =>
    sum(
      all("Payments").filter((p) => p.sale === r.id),
      net,
    );
  const recognized = (r: Row) =>
    ["Completed", "Delivered"].includes(r.status) && !!r.earned;
  const stock = (r: Row) =>
    r.weight +
    sum(
      rows.filter((m) => m.spool === r.id),
      (m) => (m.kind === "Usage" ? -m.weight : m.weight),
    );
  const cost = (r: Row, w: number) =>
    new Decimal(r.amount).mul(w).div(r.weight).round().toNumber();
  const reversed = new Set(
    all("Adjustments")
      .map((a) => a.reverses)
      .filter(Boolean),
  );
  const jobCost = (j: Row) =>
    num(j, "running") +
    sum(
      all("Usage").filter((u) => u.job === j.id && !reversed.has(u.id)),
      (u) => u.amount,
    );
  const production = (r: Row) =>
    sum(
      all("Jobs").filter((j) => j.sale === r.id),
      jobCost,
    ) + num(r, "direct");
  const balance = (r: Row) => value(r) - collected(r);
  const payment = (r: Row) =>
    balance(r) < 0
      ? "Overpaid"
      : collected(r) === 0
        ? all("Payments").some((p) => p.sale === r.id && p.type === "Refund")
          ? "Refunded"
          : "Unpaid"
        : balance(r) === 0
          ? "Fully paid"
          : "Partially paid";
  const financing = (r: Row) =>
    r.amount +
    num(r, "charges") -
    sum(
      all("Installments").filter((i) => i.account === r.id && i.paid),
      (i) => i.amount,
    );
  const flows = rows
    .filter(
      (r) =>
        ["Capital", "Payments"].includes(r.kind) ||
        (["Expenses", "Installments"].includes(r.kind) && r.paid),
    )
    .map((r) => ({
      ...r,
      date: r.paid || r.date,
      amount:
        r.kind === "Payments"
          ? net(r)
          : r.kind === "Capital" && r.type !== "Withdrawal"
            ? r.amount
            : -r.amount,
    }));
  function metrics(from: string, to: string) {
    const within = (d: string) => d >= from && d <= to;
    const earned = all("Orders").filter(
      (r) => recognized(r) && within(r.earned),
    );
    const sales = sum(earned, value),
      gross = sales - sum(earned, production);
    const expenses = sum(
      all("Expenses").filter((r) => within(r.date) && r.type === "Operating"),
      (r) => r.amount,
    );
    const cash = sum(
      flows.filter((r) => r.date <= to),
      (r) => r.amount,
    );
    return {
      sales,
      gross,
      expenses,
      profit: gross - expenses,
      collections: sum(
        all("Payments").filter((r) => within(r.date)),
        net,
      ),
      opening: sum(
        flows.filter((r) => r.date < from),
        (r) => r.amount,
      ),
      cash,
    };
  }
  return {
    all,
    find,
    linked,
    value,
    net,
    collected,
    recognized,
    stock,
    cost,
    jobCost,
    reversed,
    production,
    balance,
    payment,
    financing,
    flows,
    metrics,
  };
}
