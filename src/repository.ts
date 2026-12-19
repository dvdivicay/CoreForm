import { invoke } from "@tauri-apps/api/core";
import type { Row } from "./domain";
export async function confirmProposal(rows: Row[], batch: Row[]) {
  if (!batch.length) throw Error("Empty proposal");
  const expected = rows.map((r) => [r.id, r.rev || 0]);
  const result = await invoke<Row[]>("confirm_core", { batch, expected });
  if (
    !Array.isArray(result) ||
    !batch.every((r) => {
      const saved = result.find((x) => x.id === r.id);
      return (
        saved &&
        saved.rev === (r.rev || 0) + 1 &&
        Object.entries(r).every(
          ([key, value]) => key === "rev" || saved[key] === value,
        )
      );
    })
  )
    throw Error("Unverified result");
  return result;
}
