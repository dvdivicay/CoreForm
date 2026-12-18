import { test, expect } from "vitest";
import { converse, empty, greeting } from "./conversation";
import { fresh, settings } from "./schema";
import { money } from "./domain";
const rows = [
  settings(),
  { ...fresh("Orders"), id: "A", earned: "2024-02-29", status: "Completed" },
  { ...fresh("Orders"), id: "B", earned: "2024-03-02", status: "Delivered" },
  { ...fresh("Lines"), sale: "A", amount: 10000 },
  { ...fresh("Lines"), sale: "B", amount: 12500 },
  {
    ...fresh("Spools"),
    id: "S",
    weight: 1000000,
    amount: 80000,
    material: "PETG",
  },
];
function session() {
  const memory = empty();
  return (q: string) => converse(rows, q, memory, undefined, "", "2024-03-03");
}
test("financial followups include leap day and compare chronologically", () => {
  const ask = session();
  for (const q of [
    "How much did I earn this month?",
    "What's my revenue this month?",
    "Show me my monthly sales",
    "Core, how are we doing financially this month?",
  ])
    expect(ask(q).value).toBe(money(12500));
  expect(ask("How about last month?").value).toBe(money(10000));
  expect(ask("Compare them").body).toContain("25.0%");
  expect(ask("revenue 2024-02-29 to 2024-03-02").value).toBe(money(22500));
  expect(ask("revenue 2024-02-30").value).toBeUndefined();
});
test("drafts remain unposted and request missing information", () => {
  const before = structuredClone(rows),
    ask = session();
  expect(
    ask("Prepare a quotation for a 150-gram PETG print that takes six hours")
      .draft?.[1],
  ).toMatchObject({ hours: 6, grams: 150 });
  expect(
    ask("prepare an order for two custom keychains").draft?.[1],
  ).toMatchObject({ quantity: 2, name: "custom keychains" });
  expect(ask("create a draft expense for filament").draft).toBeUndefined();
  expect(ask("PHP 699").draft?.[0]).toMatchObject({
    amount: 69900,
    type: "Inventory",
  });
  expect(ask("delete all orders").route).toBeUndefined();
  expect(rows).toEqual(before);
});
test("navigation, filtering and greeting use supplied records", () => {
  const ask = session();
  expect(ask("Open the pricing calculator").route?.page).toBe("Calculator");
  expect(ask("Show me my PETG filament stock").route?.ids).toEqual(["S"]);
  expect(ask("Show me my PLA stock").value).toEqual("0 g");
  expect(greeting(rows, 10)).toContain("Good morning, Jay");
  expect(ask("Compare them").value).toBeUndefined();
});

test("result references retain customer and ordered product identity", () => {
  const memory = empty();
  const rr = [
    ...rows.map((r) =>
      r.kind === "Orders"
        ? { ...r, name: "Project " + r.id, customer: "CU-1" }
        : r.kind === "Lines"
          ? { ...r, product: r.sale === "A" ? "P1" : "P2" }
          : r,
    ),
    { ...fresh("Customers"), id: "CU-1", name: "Fixture Person" },
    { ...fresh("Products"), id: "P1", name: "Bracket" },
    { ...fresh("Products"), id: "P2", name: "Panel" },
  ];
  const ask = (q: string) =>
    converse(rr, q, memory, undefined, "", "2024-03-03");
  expect(ask("Top products this year").body).toContain("Panel");
  expect(ask("Tell me about the second product").heading).toBe("Bracket");
  expect(ask("Find order B").heading).toBe("Project B");
  expect(ask("What does that customer owe?").value).toBe(money(22500));
  expect(ask("Sales next month").value).toBeUndefined();
});
test("financial context remains independent of unrelated requests", () => {
  const ask = session();
  expect(ask("How about last month?").value).toBeUndefined();
  expect(ask("Show this month's financial report").route?.period).toEqual({
    from: "2024-03-01",
    to: "2024-03-03",
  });
  expect(ask("How much was my profit last month?").value).toBe(money(10000));
  expect(ask("Compare those results").value).toBeUndefined();
});
