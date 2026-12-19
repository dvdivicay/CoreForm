// @vitest-environment jsdom
import { afterEach, expect, test, vi } from "vitest";
import { cleanup, render, fireEvent, waitFor } from "@testing-library/react";
import { invoke } from "@tauri-apps/api/core";
import { Assistant } from "./Assistant";
import { fresh, settings } from "./schema";
import { type Row } from "./domain";
import { useState } from "react";
vi.mock("@tauri-apps/api/core", () => ({ invoke: vi.fn() }));
afterEach(() => {
  cleanup();
  vi.resetAllMocks();
  window.localStorage?.clear();
});
function mount() {
  const suggest = vi.fn();
  function App() {
    const [rows, set] = useState<Row[]>([
      settings(),
      { ...fresh("Customers"), id: "C-100", name: "Taylor", rev: 1 },
    ]);
    return (
      <Assistant
        rows={rows}
        page="Dashboard"
        suggest={suggest}
        edit={vi.fn()}
        close={vi.fn()}
        question=""
        onVerified={set}
      />
    );
  }
  const ui = render(<App />);
  const send = (value: string) => {
    fireEvent.change(ui.getByLabelText("Question"), { target: { value } });
    fireEvent.click(ui.getByLabelText("Send"));
  };
  return { ui, send };
}
test("only visual confirmation saves the latest proposal and verifies returned rows", async () => {
  const { ui, send } = mount();
  vi.mocked(invoke).mockImplementation(async (_cmd, args) =>
    (args as { batch: Row[] }).batch.map((r) => ({ ...r, rev: 1 })),
  );
  send("Record PHP 150 for packaging supplies via GCash");
  await ui.findByText("Confirm and save");
  send("Actually change the amount to PHP 250");
  await ui.findByText("Inactive preview");
  send("yes");
  await ui.findByText(/Voice alone cannot save/);
  expect(invoke).not.toHaveBeenCalledWith("confirm_core", expect.anything());
  fireEvent.click(ui.getByText("Confirm and save"));
  await ui.findByText("Record saved");
  const saves = vi
    .mocked(invoke)
    .mock.calls.filter(([cmd]) => cmd === "confirm_core");
  expect(saves).toHaveLength(1);
  expect(saves[0][1]).toMatchObject({
    batch: [{ kind: "Expenses", amount: 25000 }],
    expected: [
      ["business", 0],
      ["C-100", 1],
    ],
  });
});
test("discard invalidates the preview and missing results never claim success", async () => {
  const { ui, send } = mount();
  vi.mocked(invoke).mockResolvedValue([]);
  send("Record PHP 150 for packaging supplies via Cash");
  fireEvent.click(await ui.findByText("Discard"));
  expect(ui.queryByText("Confirm and save")).toBeNull();
  send("Record PHP 300 for packaging supplies via Cash");
  fireEvent.click(await ui.findByText("Confirm and save"));
  await waitFor(() => expect(ui.getByText(/couldn't verify/)).toBeTruthy());
  expect(ui.queryByText("Record saved")).toBeNull();
  expect(ui.queryByText("Confirm and save")).toBeNull();
});
