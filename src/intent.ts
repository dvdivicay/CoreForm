import { z } from "zod";
import type { Selection } from "./providers";

const keys = [
  "customer",
  "item",
  "material",
  "color",
  "quantity",
  "grams",
  "hours",
  "minutes",
  "margin",
  "design",
  "finish",
  "pack",
  "unitPrice",
  "kgPrice",
  "discount",
  "amount",
  "date",
  "due",
  "time",
  "method",
  "phone",
  "email",
  "notes",
  "order",
  "job",
  "printer",
  "spool",
  "account",
  "reason",
  "category",
  "page",
  "status",
] as const;
type Key = (typeof keys)[number];
export type Facts = Partial<Record<Key, string>>;
export const tools = {
  price: ["Estimate print cost", "read"],
  prepare_quote: ["Prepare quotation", "draft"],
  prepare_order: ["Prepare order", "draft"],
  prepare_customer: ["Create customer", "draft"],
  update_customer: ["Update customer", "draft"],
  prepare_payment: ["Record payment", "draft"],
  prepare_expense: ["Record expense", "draft"],
  prepare_installment: ["Pay installment", "draft"],
  add_spool: ["Receive spool", "draft"],
  adjust_stock: ["Reconcile stock", "draft"],
  log_usage: ["Record consumption", "draft"],
  prepare_job: ["Queue print job", "draft"],
  update_job: ["Update print job", "draft"],
  customer_history: ["Customer history", "read"],
  inventory_value: ["Value stock", "read"],
  schedule: ["Production schedule", "read"],
  production_hours: ["Logged hours", "read"],
  spending: ["Expense breakdown", "read"],
  compare_months: ["Compare revenue", "read"],
  cash: ["Closing cash", "read"],
  navigate: ["Open module", "read"],
} as const;
export type Task = keyof typeof tools;
export type Workflow = {
  task: Task;
  facts: Facts;
  awaiting?: Key;
  perOrder?: boolean;
  calculated?: boolean;
  deposit?: boolean;
  settle?: boolean;
};
export type SessionWork = { current?: Workflow; previous?: Workflow };
const rules: [RegExp, Task][] = [
  [
    /compare.*(revenue|sales).*month|revenue.*month.*(?:vs|versus)/,
    "compare_months",
  ],
  [/spending.*most|expense breakdown|biggest expense/, "spending"],
  [/inventory value|value.*(?:stock|inventory|filament)/, "inventory_value"],
  [/production schedule|what.*(?:printing|scheduled).*tomorrow/, "schedule"],
  [
    /(?:print|printing|production) hours|hours.*(?:print|accumulat)/,
    "production_hours",
  ],
  [
    /history|previous purchases|what.*(?:bought|ordered before)|\bowe\b/,
    "customer_history",
  ],
  [
    /installment.*(?:pay|paid)|(?:pay|paid).*installment/,
    "prepare_installment",
  ],
  [
    /\b(?:received|record|add|log|paid|settle)\b.*(?:down ?payment|deposit|payment|paid|remaining balance)|\bpaid\b.*(?:balance|php|pesos|\d)/,
    "prepare_payment",
  ],
  [/adjust|set.*(?:stock|remaining)/, "adjust_stock"],
  [/(?:add|receive|bought|new).*spool/, "add_spool"],
  [/assign.*order.*(?:printer|to)/, "prepare_job"],
  [
    /(?:failed|complete|finish|mark|update|assign).*(?:print|job|order)|(?:print|job).*(?:failed|completed)/,
    "update_job",
  ],
  [
    /\b(queue|schedule|start|create|add)\b.*(?:job|printing|printer)/,
    "prepare_job",
  ],
  [
    /(?:record|log|add|used|consume).*(?:consumption|usage|grams?|filament used)/,
    "log_usage",
  ],
  [
    /\b(?:record|log|add|spent|paid|bought)\b.*(?:expense|supplies|packaging|php|pesos|₱|\d)/,
    "prepare_expense",
  ],
  [/\b(?:update|edit|change)\b.*(?:customer|phone|email)/, "update_customer"],
  [
    /\b(?:add|make|create|register|new)\b.*(?:customer|client)\b(?! order)/,
    "prepare_customer",
  ],
  [
    /\b(?:add|register|make|new|create|save|convert|prepare|another)\b.*(?:order|purchase)|\bordered\b/,
    "prepare_order",
  ],
  [/quotation|quote\b/, "prepare_quote"],
  [
    /(?:calculate|work out|estimate|price|how much).*(?:grams?|\d\s*g\b|model|print|cost|price)/,
    "price",
  ],
];
export const normalize = (s: string) =>
  s
    .toLowerCase()
    .replace(/(\d),(?=\d{3}\b)/g, "$1")
    .replace(/(\d)-(?=[a-z])/g, "$1 ")
    .replace(
      /\b(one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)\b/g,
      (n) =>
        String(
          "zero one two three four five six seven eight nine ten eleven twelve"
            .split(" ")
            .indexOf(n),
        ),
    )
    .replace(/\b(\d+) hundred(?: (?:and )?(\d+))?\b/g, (_, a, b) =>
      String(+a * 100 + Number(b || 0)),
    )
    .replace(/^(?:hey )?core[, ]+/, "")
    .replace(/[.!?]+$/, "")
    .trim();
const schema = z
  .array(
    z
      .object({ key: z.enum(keys), value: z.string().trim().min(1).max(160) })
      .strict(),
  )
  .max(20);
export function plan(
  input: string,
  selection: Selection | undefined,
  active?: Workflow,
) {
  const q = normalize(input);
  const fields: Facts = {};
  for (const { key, value } of schema.parse(selection?.fields ?? [])) {
    if (!input.toLowerCase().includes(value.toLowerCase()) || fields[key])
      throw Error("Unverified field");
    const normalized = normalize(value);
    if (/^\d+(?:\.\d+)?$/.test(normalized)) {
      const numbers = q.match(/\d+(?:\.\d+)?/g) || [];
      if (!numbers.some((v) => v === normalized))
        throw Error("Please verify the number.");
      if (
        key === "quantity" &&
        !new RegExp(
          "\\b" +
            normalized +
            "\\b(?!\\s*(?:grams?|g\\b|h\\b|hours?|minutes?|kg|%|percent|pesos?|php))",
        ).test(q)
      )
        continue;
    }
    fields[key] = normalized;
  }
  if (/\b(?:cancel|discard|undo)\b/.test(q) && !active) return;
  const named = selection?.task;
  const modeled =
    named && Object.hasOwn(tools, named) ? (named as Task) : undefined;
  const orderRequest =
    /\b(?:add|make|register|create|prepare|new|another)\b.*\b(?:order|purchase)\b|\bordered\b/.test(
      q,
    );
  const rule = orderRequest
    ? "prepare_order"
    : rules.find(([r]) => r.test(q))?.[1];
  const continuing =
    active &&
    (/^(?:actually|now|instead|use|include|apply|change|make (?:it|that)|add (?:a )?(?:design|packaging|discount)|what if|compare.*margin|calculate it|resume|per |each |for the whole|correct|set (?:the )?(?:price|margin))\b/.test(
      q,
    ) ||
      named === "continue_work" ||
      (!rule && !!active.awaiting && !/^(what|how|show|open|tell)\b/.test(q)));
  let task = continuing ? active.task : modeled || rule;
  if (active && /(?:save|convert|turn|make).*(?:order|quotation|quote)/.test(q))
    task = /order/.test(q) ? "prepare_order" : "prepare_quote";
  if (!task) return;
  const resume =
    active &&
    (continuing ||
      (["price", "prepare_order", "prepare_quote"].includes(active.task) &&
        /^(save|convert|turn|make that|calculate it)/.test(q)));
  const w: Workflow = resume
    ? { ...active, task, facts: { ...active.facts } }
    : { task, facts: {} };
  const f = w.facts;
  const put = (key: Key, value?: string) => {
    if (value) f[key] = value.trim();
  };
  const pick = (key: Key, re: RegExp) =>
    put(key, q.match(re)?.[1] || fields[key]);
  for (const key of [
    "customer",
    "item",
    "material",
    "color",
    "category",
    "method",
    "account",
    "printer",
    "order",
    "job",
    "spool",
    "status",
    "page",
  ] as const)
    put(key, fields[key]);
  const sale = ["price", "prepare_order", "prepare_quote"].includes(task);
  const money = String.raw`(?:php|₱|pesos?)?\s*(\d+(?:\.\d+)?)`;
  for (const [key, units] of Object.entries({
    grams: "g|grams?",
    hours: "h|hours?|hrs?",
    minutes: "m|min|minutes?",
    margin: "%|percent",
  }))
    pick(
      key as Key,
      new RegExp("(\\d+(?:\\.\\d+)?)\\s*(?:" + units + ")(?=\\s|$|[.,])"),
    );
  const kg = q.match(/(\d+(?:\.\d+)?)\s*[- ]?(?:kg|kilograms?)\b/);
  if (kg) f.grams = String(Number(kg[1]) * 1000);
  if (!f.grams && /one-kilogram|1-kilogram/.test(q)) f.grams = "1000";
  if (sale) {
    if (
      /^(?:actually )?(?:make (?:that|it)|change (?:that|it) to)\s+\d+$/.test(
        q,
      ) &&
      !fields.quantity
    )
      throw Error("Which value should I change? Please include units.");
    if (/discount.*\d+\s*%|\d+\s*%.*discount/.test(q))
      throw Error("Please give the discount in pesos.");
    if (w.awaiting === "unitPrice")
      put("unitPrice", q.match(/^(?:php|₱)\s*(\d+(?:\.\d+)?)(?: each)?$/)?.[1]);
    pick(
      "quantity",
      /\b(?:quantity(?: of)?|qty|for|ordered|wants?|need|make|order|to)\s+(\d+)(?![.\d])\s+(?!g\b|grams?|hours?|min|pesos?|php|kg|percent|%)/,
    );
    put(
      "unitPrice",
      q.match(/(?:php|₱)\s*(\d+(?:\.\d+)?)\s*(?:each|per unit)/)?.[1],
    );
    for (const [key, pattern] of Object.entries({
      design: "design(?: fee| labor)?",
      finish: "finishing(?: cost)?",
      pack: "packaging|packing",
      kgPrice: "filament price|price per (?:kg|kilogram)",
      discount: "discount",
      unitPrice: "selling price|unit price|sell (?:it )?for|charge",
    })) {
      const after = new RegExp(
        "(?:" + pattern + ")\\s*(?:of|is|to|at|for|=)?\\s*" + money,
      );
      const before = new RegExp(
        money + "\\s*(?:pesos? )?(?:for )?(?:" + pattern + ")",
      );
      put(
        key as Key,
        q.match(after)?.[1] || q.match(before)?.[1] || fields[key as Key],
      );
    }
    if (/per order|whole order|total packaging|entire order/.test(q))
      w.perOrder = true;
    else if (
      /per (?:unit|item|piece)|each/.test(q) &&
      (/pack/.test(q) || w.awaiting === "pack")
    )
      w.perOrder = false;
    if (
      /\bcalculate it\b/.test(q) ||
      f.grams ||
      f.hours ||
      f.minutes ||
      task === "price"
    )
      w.calculated = true;
    if (/calculate it/.test(q)) delete f.unitPrice;
    if (/^\d+(?:\.\d+)? (?:pesos?|php)(?: each)?$/.test(q))
      f.unitPrice = q.split(" ")[0];
  }
  if (
    [
      "prepare_payment",
      "prepare_expense",
      "prepare_installment",
      "add_spool",
    ].includes(task)
  ) {
    pick(
      "amount",
      /(?:php|₱|amount(?: of)?|cost(?:ing)?|paid|spent|record(?: a)?|for)\s*(\d+(?:\.\d+)?)(?![.\d]|\s*(?:kg|g\b|grams|hours))/,
    );
    put("amount", q.match(/(\d+(?:\.\d+)?)\s*(?:pesos?|php)\b/)?.[1]);
    if (/deposit|down ?payment/.test(q)) w.deposit = true;
    if (/remaining balance|paid in full|settle.*balance/.test(q))
      w.settle = true;
  }
  pick(
    "color",
    /\b(blue|black|white|red|yellow|green|pink|purple|silver|gray|grey|orange|transparent)\b/,
  );
  pick("material", /\b(petg|pla\+?|abs|tpu|nylon|asa)\b/);
  pick("phone", /((?:\+?\d)[\d-]{6,17})\b(?!-\d)/);
  pick("email", /([\w.+-]+@[\w.-]+\.\w+)/);
  if (/notes?[: ]/.test(q))
    f.notes = input
      .split(/\bnotes?[: ]+/i)
      .at(-1)
      ?.slice(0, 140);
  pick("reason", /(?:because(?: of)?|due to|reason|failed from)\s+(.+)/);
  const date = q.match(
    /\b(\d{4}-\d\d-\d\d|today|yesterday|tomorrow|next (?:monday|tuesday|wednesday|thursday|friday|saturday|sunday))\b/,
  )?.[1];
  put(sale || /due/.test(q) ? "due" : "date", date);
  for (const key of ["due", "date", "time"] as const)
    if (!date) put(key, fields[key]);
  put("time", q.match(/\b(\d{1,2}(?::\d{2})?\s*(?:am|pm)|\d\d?:\d\d)\b/)?.[1]);
  if (
    w.awaiting &&
    !/^(?:actually|resume|undo|yes|no|confirm|save|calculate|change|use)/.test(
      q,
    )
  ) {
    if (
      ["amount", "unitPrice", "quantity", "grams", "hours", "margin"].includes(
        w.awaiting,
      ) &&
      /^\d+(\.\d+)?$/.test(q)
    )
      put(w.awaiting, q);
    if (
      ["customer", "item", "reason", "category"].includes(w.awaiting) &&
      !fields[w.awaiting] &&
      !rule
    )
      put(w.awaiting, q);
  }
  delete w.awaiting;
  return w;
}
