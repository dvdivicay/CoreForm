import { invoke } from "@tauri-apps/api/core";
import { useEffect, useState, lazy, Suspense } from "react";
const Model = lazy(() => import("./Model"));
export function Attachments({ owner }: { owner: string }) {
  const [model, preview] = useState("");
  const [names, list] = useState<string[]>([]),
    [message, show] = useState("");
  useEffect(() => {
    invoke<string[]>("files", { owner, name: "" })
      .then(list)
      .catch((e) => show(String(e)));
  }, [owner]);
  return (
    <section>
      <h3>Local files · 24 MiB per file</h3>
      <input
        type="file"
        accept=".jpg,.jpeg,.png,.webp,.pdf,.stl,.3mf,.step,.stp,.dxf,.dwg,.iges,.obj,.f3d"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (!f) return;
          if (f.size > 24 * 1024 * 1024) return show("File exceeds 24 MiB");
          const reader = new FileReader();
          reader.onerror = () => show("Cannot read file");
          reader.onload = () =>
            invoke<string[]>("files", {
              owner,
              name: f.name,
              data: String(reader.result).split(",")[1],
            })
              .then((a) => {
                list(a);
                window.dispatchEvent(
                  new CustomEvent("file-added", { detail: owner }),
                );
                show("Attached");
              })
              .catch((e) => show(String(e)));
          reader.readAsDataURL(f);
        }}
      />
      {names
        .filter((n) => /\.stl$/i.test(n))
        .map((n) => (
          <button key={n} onClick={() => preview(model === n ? "" : n)}>
            {model === n ? "Close preview" : "Inspect " + n}
          </button>
        ))}
      {model && (
        <Suspense fallback={<p>Loading viewer…</p>}>
          <Model key={model} owner={owner} name={model} />
        </Suspense>
      )}
      {names.map((name) => (
        <button
          key={name}
          onClick={async () => {
            try {
              const value = await invoke<string>("files", { owner, name });
              const a = document.createElement("a");
              a.href = URL.createObjectURL(
                new Blob([
                  Uint8Array.from(atob(value), (c) => c.charCodeAt(0)),
                ]),
              );
              a.download = name;
              a.click();
              setTimeout(() => URL.revokeObjectURL(a.href), 30000);
            } catch (e) {
              show(String(e));
            }
          }}
        >
          Save copy · {name}
        </button>
      ))}
      <p>{message}</p>
    </section>
  );
}
