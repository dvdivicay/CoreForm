import { CostChart } from "./CostChart";
import { useState } from "react";
import {
  calculate,
  initial,
  defaults,
  ledger,
  type Row,
  num,
  money,
  presets,
} from "./domain";
import { fresh, labels } from "./schema";
import type { Commit } from "./Editor";
const costLabels: Record<string, string> = {
  kgPrice: "PHP per kg",
  fee: "CAD selling fee",
  design: "CAD labor",
  post: "Post-processing",
  step: "Round unit up",
  pack: "Packaging",
  finish: "Finishing labor",
  cost: "Total cost",
  perUnit: "Cost per unit",
  unit: "Unit selling price",
  total: "Order revenue",
  target: "Before minimum",
  perGram: "Cost per gram",
  perHour: "Cost per hour",
  achieved: "Achieved margin",
  allowance: "Failure allowance",
};
export function Calculator({
  rows,
  commit,
  edit,
}: {
  rows: Row[];
  commit: Commit;
  edit: (r: Row, lines?: Row[]) => void;
}) {
  const l = ledger(rows),
    config = l.find("business");
  const [p, set] = useState<Record<string, number>>(() => ({
    ...initial,
    ...Object.fromEntries(
      Object.keys(defaults).map((k) => [k, num(config, k)]),
    ),
  }));
  const [name, title] = useState(""),
    [separate, bill] = useState(false),
    [markup, mode] = useState(false),
    [error, show] = useState("");
  const [extra, add] = useState<{ grams: number; kgPrice: number }[]>([]);
  const choices = {
    ...presets,
    ...Object.fromEntries(
      l
        .all("Presets")
        .map((a) => [
          a.name,
          ["margin", "risk", "finish", "fee"].map((k) => num(a, k)),
        ]),
    ),
  };
  let result;
  try {
    result = calculate(p, separate, markup, extra);
  } catch {
    result = null;
  }
  const out = result;
  const estimate = {
    ...fresh("Estimates"),
    name,
    amount: out?.total || 0,
    notes: JSON.stringify({ p, extra, separate, markup }),
  };
  return (
    <div className="calc">
      <section>
        <label>
          Project
          <input value={name} onChange={(e) => title(e.target.value)} />
        </label>
        <div className="grid grid-cols-3 gap-3">
          <label>
            Preset
            <select
              defaultValue=""
              onChange={(e) => {
                const [margin, risk, finish, fee] = choices[e.target.value];
                set({ ...p, margin, risk, finish, fee });
              }}
            >
              <option disabled value="">
                Custom
              </option>
              {Object.keys(choices).map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
          </label>
          {["Printers", "Spools"].map((k) => (
            <label key={k}>
              {k}
              <select
                defaultValue=""
                onChange={(e) => {
                  const r = l.find(e.target.value);
                  set({
                    ...p,
                    ...(k === "Printers"
                      ? {
                          basis: num(r, "basis") / 100,
                          reserve: num(r, "reserve") / 100,
                          watts: num(r, "watts"),
                          life: num(r, "life"),
                        }
                      : {
                          kgPrice:
                            Math.round((1e6 * r.amount) / r.weight) / 100,
                        }),
                  });
                }}
              >
                <option disabled value="">
                  Manual
                </option>
                {l.all(k).map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
            </label>
          ))}
        </div>
        {!p.basis && (
          <p className="warn">
            Machine cost is zero. Confirm the acquisition basis before quoting.
          </p>
        )}
        <p>
          Enter grams and duration per unit. Exclude support and purge if
          already included. Prices in PHP.
        </p>
        <div className="grid grid-cols-4 gap-3">
          {Object.entries(p).map(([k, v]) => (
            <label key={k}>
              {k === "margin" && markup
                ? "Markup %"
                : costLabels[k] || labels[k] || k}
              <input
                type="number"
                min="0"
                step="any"
                value={Number.isNaN(v) ? "" : v}
                onChange={(e) => set({ ...p, [k]: e.target.valueAsNumber })}
              />
            </label>
          ))}
        </div>
        {extra.map((a, i) => (
          <div key={i} className="flex gap-3">
            {(["grams", "kgPrice"] as const).map((k) => (
              <label key={k}>
                {costLabels[k] || k}
                <input
                  type="number"
                  value={a[k]}
                  onChange={(e) =>
                    add(
                      extra.map((v, j) =>
                        i === j ? { ...a, [k]: +e.target.value } : v,
                      ),
                    )
                  }
                />
              </label>
            ))}
            <button onClick={() => add(extra.filter((x) => x !== a))}>
              Remove
            </button>
          </div>
        ))}
        <button onClick={() => add([...extra, { grams: 0, kgPrice: 0 }])}>
          + Material
        </button>
        <label>
          <input
            type="checkbox"
            checked={separate}
            onChange={() => bill(!separate)}
          />{" "}
          Separate CAD fee
        </label>
        <label>
          <input
            type="checkbox"
            checked={markup}
            onChange={() => mode(!markup)}
          />{" "}
          Use markup
        </label>
      </section>
      <section>
        <h2>Cost breakdown</h2>
        {out ? (
          <>
            <CostChart out={out} />
            <details>
              <summary>Detailed calculations</summary>
              {Object.entries(out).map(([k, v]) => (
                <div key={k} className="pair">
                  <span>{costLabels[k] || k}</span>
                  <strong>
                    {["achieved", "markup"].includes(k)
                      ? (100 * v).toFixed(2) + "%"
                      : money(v)}
                  </strong>
                </div>
              ))}
            </details>
            <footer>
              <button
                disabled={!name}
                onClick={() => commit([estimate]).catch((e) => show(String(e)))}
              >
                Save
              </button>
              <button
                className="primary"
                disabled={!name}
                onClick={() =>
                  edit(
                    {
                      ...fresh("Quotes"),
                      name,
                      cad: separate ? Math.round(p.fee * 100) : 0,
                    },
                    [
                      {
                        ...fresh("Lines"),
                        name,
                        quantity: p.quantity,
                        amount: out.unit,
                        estimated: out.cost,
                        grams: p.grams,
                        hours: p.hours + p.minutes / 60,
                      },
                    ],
                  )
                }
              >
                Quote
              </button>
            </footer>
          </>
        ) : (
          <p>Check inputs. Margin must be below 100%.</p>
        )}
        {error}
      </section>
    </div>
  );
}
