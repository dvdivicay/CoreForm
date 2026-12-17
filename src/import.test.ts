import { test, expect } from "vitest";
import { Workbook } from "exceljs";
import { sheets, mapping, inspect } from "./import";
test("V2 missing sheet and header rejection, demo isolation, missing links and repeat safety", async () => {
  const book = new Workbook();
  expect(() => inspect(book, [])).toThrow();
  for (const title of sheets) book.addWorksheet(title);
  expect(() => inspect(book, [])).toThrow();
  for (const [title, [, h, header, fields]] of Object.entries(mapping))
    book
      .getWorksheet(title)!
      .getRow(h)
      .getCell(fields.split(" ").indexOf("id") + 1).value = header;
  const s = book.getWorksheet("Customers")!;
  s.getRow(6).values = ["C1", "Synthetic"];
  s.getRow(7).values = ["C2", "DEMO"];
  book.getWorksheet("Payments")!.getRow(2).values = [
    "P1",
    "missing",
    new Date(),
    "Deposit",
    50,
  ];
  const copy = new Workbook();
  await copy.xlsx.load(await book.xlsx.writeBuffer());
  const preview = inspect(copy, []);
  expect(preview.batch.map((r) => r.id)).toEqual(["C1"]);
  expect(preview.issues[0]).toContain("Unresolved sale");
  expect(preview.skipped).toHaveLength(1);
  expect(inspect(copy, [], true).batch).toHaveLength(2);
  expect(inspect(copy, preview.batch).batch).toHaveLength(0);
});
