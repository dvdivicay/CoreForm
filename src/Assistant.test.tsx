// @vitest-environment jsdom
import { afterEach, expect, test, vi } from "vitest";
import { cleanup, render, fireEvent } from "@testing-library/react";
import { invoke } from "@tauri-apps/api/core";
import { Assistant } from "./Assistant";
import { fresh } from "./schema";
vi.mock("@tauri-apps/api/core", () => ({ invoke: vi.fn() }));
afterEach(() => {
  window.localStorage?.clear();
  cleanup();
  vi.resetAllMocks();
});
function setup() {
  const item = { ...fresh("Products"), name: "Fixture", amount: 2300 };
  const edit = vi.fn(),
    suggest = vi.fn();
  const ui = render(
    <Assistant
      page="Products"
      rows={[item]}
      question=""
      close={vi.fn()}
      edit={edit}
      suggest={suggest}
    />,
  );
  return { ui, item, edit, suggest };
}
test("offline quote requires review and never invokes storage", async () => {
  const { ui, item, edit } = setup();
  fireEvent.change(ui.getByLabelText("Draft context"), {
    target: { value: item.id },
  });
  fireEvent.click(ui.getByText("Draft a quotation"));
  const review = await ui.findByText("Review draft");
  expect(edit).not.toHaveBeenCalled();
  fireEvent.click(review);
  expect(edit).toHaveBeenCalledWith(
    expect.objectContaining({ kind: "Quotes" }),
    [expect.objectContaining({ product: item.id, amount: 2300, quantity: 1 })],
  );
  expect(invoke).not.toHaveBeenCalled();
});
test("only question and allowed status labels go to the selected model with offline recovery", async () => {
  const { ui, item, suggest } = setup();
  vi.mocked(invoke)
    .mockResolvedValueOnce(["mini"])
    .mockResolvedValueOnce({
      task: "profit",
      priority: "Review monthly results",
    })
    .mockRejectedValueOnce(Error());
  fireEvent.click(ui.getByText("Find local models"));
  await ui.findByText("Choose a local model.");
  fireEvent.change(ui.getByLabelText("Provider"), {
    target: { value: "mini" },
  });
  fireEvent.change(ui.getByLabelText("Draft context"), {
    target: { value: item.id },
  });
  fireEvent.change(ui.getByLabelText("Question"), {
    target: { value: "What did I earn?" },
  });
  fireEvent.click(ui.getByLabelText("Send"));
  await ui.findByText(/Net operating profit/);
  expect(invoke).toHaveBeenLastCalledWith("local_model", {
    question: "What did I earn?",
    signals: ["Review monthly results"],
    model: "mini",
  });
  expect(suggest).toHaveBeenLastCalledWith("Review monthly results");
  fireEvent.click(ui.getByText("Top products"));
  await ui.findByText(/Local model unavailable/);
  await ui.findByText(/Allocated product revenue/);
  fireEvent.click(ui.getByLabelText("Clear conversation"));
  expect(ui.queryByText(/Allocated product revenue/)).toBeNull();
  expect(suggest).toHaveBeenLastCalledWith("");
});
