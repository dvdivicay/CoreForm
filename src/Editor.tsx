import { useState } from "react";
import { useForm } from "react-hook-form";
import { X, Plus } from "lucide-react";
import { type Row, ledger, num, id } from "./domain";
import {
  fresh,
  labels,
  tokens,
  links,
  key,
  scale,
  options,
  prepare,
} from "./schema";
export type Commit = (batch: Row[]) => Promise<void>;
export function Editor({
  record,
  rows,
  close,
  commit,
  seed = [],
}: {
  record: Row;
  rows: Row[];
  close: () => void;
  commit: Commit;
  seed?: Row[];
}) {
  const l = ledger(rows),
    kind = record.kind,
    config = l.find("business");
  const sale = ["Orders", "Quotes"].includes(kind);
  const [lines, set] = useState(() =>
    seed.length ? seed : record.rev ? l.linked(record) : [fresh("Lines")],
  );
  const [error, show] = useState("");
  const {
    handleSubmit,
    register,
    formState: { isSubmitting },
  } = useForm<Record<string, string>>();
  function field(t: string, r: Row, prefix = "") {
    const k = key(t),
      factor = scale(t),
      numeric = /[$#@]/.test(t);
    const list =
      k === "method"
        ? String(config.methods).split(",")
        : k === "category"
          ? (kind === "Expenses"
              ? "Filament,Electricity,Packaging,Consumables,Printer Maintenance,Replacement Parts,Tools,Marketing,Delivery,Transportation,Other Expenses"
              : String(config.categories)
            ).split(",")
          : k === "status" || k === "type"
            ? options[r.kind]?.split("|").filter((s) => s !== "Converted")
            : undefined;
    const title =
      k === "amount" && r.kind === "Financing"
        ? "Principal or unsplit total"
        : k === "amount" && r.kind === "Lines"
          ? "Unit price"
          : labels[k] || k;
    const props = {
      ...register(prefix + k),
      required: t.includes("!"),
      defaultValue: numeric && r[k] != null ? num(r, k) / factor : (r[k] ?? ""),
    };
    return (
      <label key={prefix + k}>
        {title}
        {factor === 100 ? " (₱)" : factor === 1000 ? " (g)" : ""}
        {props.required ? " *" : ""}
        {links[k] ? (
          <select {...props}>
            <option value="">Select…</option>
            {l.all(links[k]).map((a) => (
              <option key={a.id} value={a.id}>
                {a.name || a.id} · {a.id}
              </option>
            ))}
          </select>
        ) : list ? (
          <select {...props}>
            {list.map((a) => (
              <option key={a}>{a}</option>
            ))}
          </select>
        ) : (
          <input
            {...props}
            readOnly={k === "id" && !!r.rev}
            type={
              numeric
                ? "number"
                : [
                      "date",
                      "due",
                      "paid",
                      "earned",
                      "purchased",
                      "completed",
                    ].includes(k)
                  ? "date"
                  : ["scheduled", "started"].includes(k)
                    ? "datetime-local"
                    : k === "email"
                      ? "email"
                      : "text"
            }
            step={factor === 1000 ? ".001" : k === "quantity" ? "1" : "0.01"}
          />
        )}
      </label>
    );
  }
  return (
    <dialog
      open
      aria-label={kind}
      onKeyDown={(e) => {
        if (e.key === "Escape") close();
      }}
    >
      <form
        onSubmit={handleSubmit(async (values) => {
          try {
            const read = (a: Row, prefix = "") => {
              const r = { ...a };
              for (const t of ["id!", "date!", "notes", ...tokens(a.kind)]) {
                const k = key(t),
                  v = values[prefix + k];
                if (v === undefined) continue;
                r[k] = /[$#@]/.test(t)
                  ? scale(t) === 1
                    ? Number(v)
                    : Math.round(Number(v) * scale(t))
                  : v.trim();
              }
              return prepare(r, rows);
            };
            const r = read(record),
              batch = [r];
            if (
              sale &&
              kind === "Orders" &&
              record.rev &&
              record.customer !== r.customer &&
              l.all("Payments").some((a) => a.sale === r.id)
            )
              throw Error("Cannot reassign a paid order");
            if (sale) {
              const items = lines.map((a) => ({
                ...read(a, a.id),
                [kind === "Orders" ? "sale" : "quote"]: r.id,
              }));
              if (!items.length || ledger(items).value(r) < 0)
                throw Error("Check lines and discount");
              batch.push(...items);
            }
            await commit(batch);
            close();
          } catch (e) {
            show(String(e));
          }
        })}
      >
        <header>
          <h2>
            {record.rev ? "Edit" : "New"} · {kind}
          </h2>
          <button type="button" onClick={close} aria-label="Close">
            <X />
          </button>
        </header>
        <div className="grid grid-cols-3 gap-4">
          {["id!", "date!", ...tokens(kind), "notes"].map((t) =>
            field(t, record),
          )}
        </div>
        {sale && (
          <>
            <h3>Items</h3>
            {lines.map((a) => (
              <section key={a.id}>
                <div className="grid grid-cols-4 gap-3">
                  {tokens("Lines").map((t) => field(t, a, a.id))}
                </div>
                {!a.rev && (
                  <button
                    type="button"
                    onClick={() => set(lines.filter((i) => i !== a))}
                  >
                    Remove
                  </button>
                )}
              </section>
            ))}
            <button
              type="button"
              onClick={() => set([...lines, fresh("Lines")])}
            >
              <Plus />
              Add item
            </button>
          </>
        )}
        {kind === "Usage" && (
          <p>
            Split the slicer total into non-overlapping amounts. Include failed
            runs.
          </p>
        )}
        {kind === "Expenses" && (
          <p>
            Leave paid date blank for unpaid purchases. Record each payment
            once.
          </p>
        )}
        {error && <p role="alert">{error}</p>}
        <footer>
          <button type="button" onClick={close}>
            Cancel
          </button>
          <button disabled={isSubmitting} className="primary">
            Save {kind}
          </button>
        </footer>
      </form>
    </dialog>
  );
}
export function convert(r: Row, rows: Row[]) {
  if (r.status !== "Accepted") throw Error("Accept quote first");
  const order = {
    ...r,
    ...fresh("Orders"),
    rev: 0,
    quote: r.id,
    status: "Confirmed",
  };
  return [
    { ...r, status: "Converted" },
    order,
    ...ledger(rows)
      .linked(r)
      .map((a) => ({
        ...a,
        id: id("Lines"),
        quote: "",
        sale: order.id,
        rev: 0,
      })),
  ];
}
