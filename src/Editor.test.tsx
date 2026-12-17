// @vitest-environment jsdom
import { test, expect, vi } from "vitest";
import { render, fireEvent, waitFor } from "@testing-library/react";
import { Editor, convert } from "./Editor";
import { fresh, settings } from "./schema";
import { ledger } from "./domain";
test("customer submission waits for transaction", async () => {
  const save = vi.fn().mockResolvedValue(undefined),
    close = vi.fn();
  const ui = render(
    <Editor
      record={fresh("Customers")}
      rows={[settings()]}
      close={close}
      commit={save}
    />,
  );
  fireEvent.change(ui.getByLabelText(/name/i), {
    target: { value: "Test Customer" },
  });
  fireEvent.click(ui.getByText("Save Customers"));
  await waitFor(() => expect(close).toHaveBeenCalled());
  expect(save.mock.calls[0][0][0].name).toBe("Test Customer");
});
test("accepted quote preserves items, fees and source", () => {
  const q = { ...fresh("Quotes"), status: "Accepted", cad: 1200 };
  const item = { ...fresh("Lines"), quote: q.id, quantity: 3, amount: 3500 };
  const batch = convert(q, [q, item]);
  expect(ledger(batch).value(batch[1])).toBe(11700);
  expect(batch[2].sale).toBe(batch[1].id);
  expect(batch[0].status).toBe("Converted");
});
