import { money, type Row } from "./domain";
import { labels, links, scale, tokens, key } from "./schema";
import type { Proposal } from "./operations";

export function Review({
  result,
  rows,
  confirm,
  discard,
  saving,
}: {
  result: Proposal;
  rows: Row[];
  confirm?: () => void;
  discard?: () => void;
  saving: boolean;
}) {
  const details = result.detail || [];
  const records = result.batch || [];
  const lookup = [...records, ...rows];
  return (
    <div className="corePreview">
      {details.length > 0 && (
        <dl>
          {details.map(([label, v]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
      )}
      {records.map((r) => (
        <section key={r.id}>
          <h4>
            {r.rev ? "Update" : "New"} · {r.kind}
          </h4>
          <dl>
            {[
              "id",
              "date",
              ...tokens(r.kind),
              ...(r.kind === "Installments" ? ["method"] : []),
              "notes",
            ].map((t) => {
              const k = key(t),
                value = r[k];
              if (value === undefined || value === "") return null;
              const linked =
                links[k] && lookup.find((other) => other.id === value);
              const display = linked
                ? linked.name + " · " + linked.id
                : scale(t) === 100
                  ? money(Number(value))
                  : scale(t) === 1000
                    ? Number(value) / 1000 + " g"
                    : String(value);
              return (
                <div key={k}>
                  <dt>{labels[k] || k}</dt>
                  <dd>{display}</dd>
                </div>
              );
            })}
          </dl>
        </section>
      ))}
      {records.length > 0 &&
        (confirm ? (
          <div className="coreConfirm">
            <button disabled={saving} type="button" onClick={discard}>
              Discard
            </button>
            <button
              disabled={saving}
              type="button"
              className="primary"
              onClick={confirm}
            >
              {saving ? "Saving…" : "Confirm and save"}
            </button>
          </div>
        ) : (
          <small>Inactive preview</small>
        ))}
    </div>
  );
}
