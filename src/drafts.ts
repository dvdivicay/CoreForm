import {
  calculate,
  initial,
  defaults,
  ledger,
  num,
  money,
  type Row,
} from "./domain";
import type { Memory, Reply } from "./conversation";
import { fresh } from "./schema";
import { answer } from "./assistantTools";
const numbers: Record<string, string> = {
  one: "1",
  two: "2",
  three: "3",
  four: "4",
  five: "5",
  six: "6",
  seven: "7",
  eight: "8",
  nine: "9",
  ten: "10",
};
export function prepareDraft(
  rows: Row[],
  text: string,
  mem: Memory,
  context: string,
  customer?: string,
): Reply | undefined {
  const follow =
    mem.pending && !/draft|prepare|create|quote|quotation/.test(text);
  const q = ((follow ? mem.pending + " " : "") + text)
    .replace(
      /\b(one|two|three|four|five|six|seven|eight|nine|ten)\b/g,
      (w) => numbers[w],
    )
    .replace(/(\d),(?=\d{3}\b)/g, "");
  mem.pending = undefined;
  const ask = (body: string) => {
    mem.pending = q.slice(0, 400);
    return { heading: "Draft details", body };
  };
  const l = ledger(rows),
    chosen = l.find(context);
  if (/message|email/.test(q)) return answer(rows, "message", q, context);
  if (/description/.test(q) && !q.includes("expense"))
    return answer(rows, "description", q, context);
  if (/expense/.test(q) && /draft|prepare|create/.test(q)) {
    const cost =
      q.match(
        /(?:worth|amount|php|₱|pesos?|for)\s*(?:php|₱)?\s*(\d+(?:\.\d{1,2})?)(?![\d.])/i,
      ) ||
      q.match(/\b(\d+(?:\.\d{1,2})?)\s*(?:php|pesos?)\b/) ||
      (follow ? text.match(/^(\d+(?:\.\d{1,2})?)$/) : null);
    if (!cost || Number(cost[1]) <= 0)
      return ask("How much in pesos? Include PHP before the amount.");
    const amount = Math.round(Number(cost[1]) * 100);
    if (!Number.isSafeInteger(amount)) return ask("Please check the amount.");
    const filament = /filament|spool|petg|\bpla\b/.test(q);
    return {
      heading: "Expense draft",
      value: money(amount),
      body: "Review the category and payment date before saving.",
      draft: [
        {
          ...fresh("Expenses"),
          name: q
            .replace(cost[0], "")
            .replace(/^.*?expense(?: for)?/, "")
            .trim(),
          amount,
          type: filament ? "Inventory" : "Operating",
          category: filament ? "Filament" : "",
        },
      ],
    };
  }
  if (/order/.test(q) && /draft|prepare|create/.test(q)) {
    const product = chosen?.kind === "Products" ? chosen : undefined;
    const quantity = Number(q.match(/\b(\d+)\s+(?!pesos|php)/)?.[1] || 1);
    const name =
      product?.name || q.replace(/^.*?order(?: for)?\s*(?:\d+)?\s*/, "");
    if (!name) return ask("What are we making?");
    return {
      heading: "Order draft",
      body:
        "Review " +
        quantity +
        " × " +
        name +
        ". Choose a customer and confirm the unit price.",
      draft: [
        { ...fresh("Orders"), name, customer: customer || "" },
        {
          ...fresh("Lines"),
          name,
          quantity,
          ...(product ? { product: product.id, amount: product.amount } : {}),
        },
      ],
    };
  }
  if (!/quot(e|ation)/.test(q)) return;
  if (chosen?.kind === "Products" && !/gram|\d\s*g\b/.test(q))
    return answer(rows, "quote", q, context);
  if (!/gram|hour|minute|print|\d\s*g\b/.test(q))
    return answer(rows, "quote", q, context);
  const grams = Number(q.match(/(\d+(?:\.\d+)?)\s*-?\s*g(?:rams?)?\b/)?.[1]);
  const hours = Number(
    q.match(/(\d+(?:\.\d+)?)\s*-?\s*h(?:ours?|rs?)?\b/)?.[1] || 0,
  );
  const minutes = Number(
    q.match(/(\d+)\s*-?\s*m(?:in(?:ute)?s?)?\b/)?.[1] || 0,
  );
  if (!grams || !(hours + minutes))
    return ask("What are the grams and print duration in hours or minutes?");
  const spools = l
    .all("Spools")
    .filter((s) =>
      [s.id, s.material, s.name].some(
        (k) => k && q.includes(String(k).toLowerCase()),
      ),
    );
  const spool =
    spools.find((s) => q.includes(s.id.toLowerCase())) ||
    (spools.length === 1 ? spools[0] : undefined);
  if (!spool || !spool.weight)
    return ask("Which spool ID should I use for material pricing?");
  const cfg = l.find("business");
  if (!cfg)
    return ask("Pricing settings are missing. Please check the calculator.");
  const p = {
    ...initial,
    ...Object.fromEntries(Object.keys(defaults).map((k) => [k, num(cfg, k)])),
    grams,
    hours,
    minutes,
    kgPrice: Math.round((1e6 * spool.amount) / spool.weight) / 100,
  };
  const result = calculate(p);
  const name = grams + " g " + spool.material + " print";
  return {
    heading: "Quotation draft",
    value: money(result.total),
    body:
      name +
      " · " +
      hours +
      " h " +
      minutes +
      " min · " +
      spool.id +
      ". " +
      (!p.basis ? "Machine cost is zero. " : "") +
      "Review pricing defaults and choose a customer.",
    draft: [
      { ...fresh("Quotes"), name, customer: customer || "" },
      {
        ...fresh("Lines"),
        name,
        grams,
        hours: hours + minutes / 60,
        amount: result.unit,
        estimated: result.cost,
      },
    ],
  };
}
