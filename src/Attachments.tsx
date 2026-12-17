import { invoke } from "@tauri-apps/api/core";
import { useEffect, useState } from "react";
export function Attachments({ owner }: { owner: string }) {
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
                show("Attached");
              })
              .catch((e) => show(String(e)));
          reader.readAsDataURL(f);
        }}
      />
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
