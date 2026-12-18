import { money, type calculate } from "./domain";
export function CostChart({ out }: { out: ReturnType<typeof calculate> }) {
  const other =
    out.cost -
    out.material -
    out.electricity -
    out.depreciation -
    out.maintenance -
    out.allowance;
  const items: [string, number, string][] = [
    ["Material", out.material, "var(--chart)"],
    ["Electricity", out.electricity, "#999"],
    ["Machine", out.maintenance + out.depreciation, "#626568"],
    ["Failure risk", out.allowance, "#c38d2d"],
    ["Labor & other", Math.max(0, other), "var(--text)"],
  ];
  let n = 0;
  const fill = items
    .map(([, v, c]) => {
      const a = n;
      n += (100 * v) / (out.cost || 1);
      return c + " " + a + "% " + n + "%";
    })
    .join(",");
  return (
    <div className="costChart">
      <div
        className="ring"
        style={{
          background: out.cost ? "conic-gradient(" + fill + ")" : "var(--line)",
        }}
      >
        <b>
          {(out.achieved * 100).toFixed(1)}%<small>Margin</small>
        </b>
      </div>
      <div>
        {items.map(([k, v, c]) => (
          <div className="line" key={k}>
            <span>
              <i style={{ background: c }} />
              {k}
            </span>
            {money(v)}
          </div>
        ))}
      </div>
      <div className="comparison">
        {[
          ["Production cost", out.cost],
          ["Selling price", out.total],
        ].map(([k, v]) => (
          <div key={k}>
            <div className="line">
              {k}
              <b>{money(Number(v))}</b>
            </div>
            <div className="track">
              <i
                style={{
                  width:
                    (Number(v) * 100) / Math.max(out.cost, out.total, 1) + "%",
                }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
