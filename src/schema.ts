import { type Row, num, id, today, ledger, defaults } from "./domain";
export const groups = {
  Overview: ["Dashboard"],
  Sales: ["Orders", "Quotes", "Customers", "Products", "Payments"],
  Production: [
    "Calculator",
    "Estimates",
    "Jobs",
    "Spools",
    "Usage",
    "Adjustments",
    "Printers",
    "Service",
  ],
  Finance: [
    "Expenses",
    "Cash flow",
    "Capital",
    "Financing",
    "Installments",
    "Reports",
  ],
  System: ["Milestones", "Settings", "Migration", "Recovery"],
};
export const fields: Record<string, string> = {
  Customers: "name! phone email social address status",
  Products:
    "name! sku category material color grams# hours# estimated$ amount$ status",
  Quotes:
    "customer! name! due status cad$ finishing$ delivery$ discount$ terms",
  Orders:
    "customer! name! due status earned cad$ finishing$ delivery$ discount$ direct$",
  Lines: "product name! quantity#! amount$! estimated$ grams# hours#",
  Payments: "sale! type amount$! method reference",
  Printers:
    "name! manufacturer model serial purchased basis$ life#! watts# reserve$ interval# status",
  Jobs: "sale printer! name! status scheduled started completed hours# minutes# grams# failure retry inspection",
  Spools:
    "name! brand material color weight@! amount$! supplier threshold@ storage expense",
  Usage: "job! spool! part@ support@ purge@ waste@",
  Adjustments: "spool! weight@! reason!",
  Service: "printer! name! meter# parts expense due",
  Expenses:
    "name! category type amount$! paid method supplier reference sale printer",
  Capital: "type amount$! reference",
  Financing: "name! amount$! charges$ count# installment$ due",
  Installments: "account! due! amount$! paid interest$ reference",
  Milestones: "name! due completed status progress#",
  Settings:
    "name! tagline address phone social target$ protected$ rate# watts# life# basis# reserve# risk# margin# minimum# step# backupDays# retain# methods categories",
  Presets: "name! margin# risk# finish# fee#",
};
export const links: Record<string, string> = {
  sale: "Orders",
  printer: "Printers",
  spool: "Spools",
  job: "Jobs",
  customer: "Customers",
  product: "Products",
  expense: "Expenses",
  account: "Financing",
};
export const options: Record<string, string> = {
  Customers: "Active|Archived",
  Products: "Active|In Development|Paused|Archived",
  Quotes: "Draft|Sent|Accepted|Rejected|Expired|Converted",
  Orders:
    "Inquiry|Quotation Sent|Awaiting Deposit|Confirmed|Queued|Printing|Quality Inspection|Completed|Delivered|Cancelled",
  Payments: "Deposit|Partial|Balance|Refund|Other",
  Printers: "Operational|Setup pending|Maintenance|Retired",
  Jobs: "Scheduled|Queued|Printing|Paused|Completed|Failed|Cancelled",
  Expenses:
    "Operating|Inventory|Equipment|Electricity allocation|Financing principal|Financing cost|Direct cost",
  Capital: "Opening|Contribution|Financing proceeds|Withdrawal",
  Milestones: "Not Started|In Progress|Completed|Delayed|On Hold",
};
export const labels: Record<string, string> = {
  backupDays: "Backup interval days (0 off)",
  retain: "Auto snapshots retained",
  sale: "Order",
  paid: "Paid date",
  earned: "Revenue date",
  due: "Due / valid until",
  basis: "Machine cost",
  life: "Life (hours)",
  reserve: "Maintenance / h",
  weight: "Weight",
  threshold: "Reorder at",
  direct: "Other actual costs",
  amount: "Amount",
  rate: "PHP / kWh",
  risk: "Failure %",
  margin: "Margin %",
  step: "Round up",
  target: "Monthly target",
  protected: "Protected cash",
  methods: "Methods, comma separated",
  categories: "Categories, comma separated",
  part: "Part (exclude waste)",
  estimated: "Estimated cost (line total)",
  count: "Installment count",
  interest: "Interest included",
  interval: "Service interval (h)",
};
export const locked = [
  "Spools",
  "Payments",
  "Usage",
  "Adjustments",
  "Capital",
  "Estimates",
  "Imports",
];
export const settings = () =>
  ({
    ...defaults,
    id: "business",
    kind: "Settings",
    name: "COREFORM",
    tagline: "DESIGN. PROTOTYPE. CREATE.",
    date: today(),
    methods: "Cash,GCash,Maya,Bank Transfer,Credit Card,SPayLater,Other",
    categories:
      "Keychains,Phone Stands,Desk Organizers,Headphone Stands,Electronics Enclosures,Mechanical Brackets,Robotics Components,Engineering Prototypes,Customized Products,Collectibles,Figurines,Cosplay and props,Functional products,Architectural models,Custom projects",
  }) as unknown as Row;
export const machine = () =>
  ({
    id: "MCH-001",
    kind: "Printers",
    name: "Anycubic Kobra X",
    manufacturer: "Anycubic",
    model: "Kobra X",
    life: 3000,
    watts: 150,
    reserve: 200,
    basis: 0,
    status: "Setup pending",
    date: today(),
  }) as unknown as Row;
export function fresh(kind: string) {
  return {
    kind,
    id: id(kind),
    date: today(),
    quantity: 1,
    [["Capital", "Expenses", "Payments"].includes(kind) ? "type" : "status"]:
      options[kind]?.split("|")[0] || "",
  } as Row;
}
export const tokens = (kind: string) =>
  (fields[kind] || "").split(" ").filter(Boolean);
export const key = (token: string) => token.replace(/[!$#@]/g, "");
export const scale = (token: string) =>
  token.includes("$") ? 100 : token.includes("@") ? 1000 : 1;
export function prepare(r: Row, rows: Row[]) {
  const l = ledger(rows);
  for (const t of tokens(r.kind)) {
    const k = key(t);
    if (t.includes("!") && !String(r[k] ?? "").trim())
      throw Error("Required field • " + k);
    if (
      /[$#@]/.test(t) &&
      (!Number.isFinite(Number(r[k] || 0)) ||
        Math.abs(num(r, k)) > 1e10 ||
        (num(r, k) < 0 && !(r.kind === "Adjustments" && k === "weight")))
    )
      throw Error("Invalid number • " + k);
  }
  if (
    r.kind === "Settings" &&
    (!Number.isInteger(num(r, "backupDays")) ||
      !Number.isInteger(num(r, "retain")))
  )
    throw Error("Enter whole backup days and snapshot counts");
  if (r.kind === "Milestones" && num(r, "progress") > 100)
    throw Error("Progress cannot exceed 100%");
  if (
    r.kind === "Payments" &&
    r.type === "Refund" &&
    r.amount > l.collected(l.find(r.sale))
  )
    throw Error("Refund exceeds net collections");
  if (r.kind === "Installments" && num(r, "interest") > r.amount)
    throw Error("Interest exceeds payment");
  if (r.kind === "Lines" && (!Number.isInteger(r.quantity) || r.quantity < 1))
    throw Error("Enter whole units");
  if (r.kind === "Orders" && ["Completed", "Delivered"].includes(r.status))
    r.earned ||= today();
  if (r.kind === "Printers" && !num(r, "life"))
    throw Error("Enter machine lifetime");
  if (r.kind === "Usage") {
    r.weight = ["part", "support", "purge", "waste"].reduce(
      (s, k) => s + num(r, k),
      0,
    );
    if (!r.weight) throw Error("Enter consumption once, separating waste");
    r.amount = l.cost(l.find(r.spool), r.weight);
  }
  if (r.kind === "Jobs") {
    const p = l.find(r.printer);
    if (!p?.life) throw Error("Set printer lifetime");
    if (!r.rev || r.printer !== l.find(r.id)?.printer)
      r.hourly =
        num(p, "basis") / num(p, "life") +
        num(p, "reserve") +
        (num(p, "watts") * num(l.find("business"), "rate")) / 10;
    r.running = Math.round(
      num(r, "hourly") * (num(r, "hours") + num(r, "minutes") / 60),
    );
    if (r.status === "Failed" && !r.failure)
      throw Error("Enter failure reason");
  }
  return r;
}
