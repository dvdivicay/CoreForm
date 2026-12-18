import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  getPaginationRowModel,
  flexRender,
  type ColumnDef,
} from "@tanstack/react-table";
import { ArrowUpDown } from "lucide-react";
import type { Row } from "./domain";
const columns: ColumnDef<Row>[] = [
  {
    accessorKey: "id",
    header: "Reference",
    cell: (c) => <code>{String(c.getValue())}</code>,
  },
  { accessorKey: "date", header: "Date" },
  {
    id: "name",
    accessorFn: (r) =>
      r.name || r.sale || r.job || r.spool || r.account || r.type,
    header: "Details",
  },
  {
    id: "state",
    accessorFn: (r) => r.status || r.type || r.method,
    header: "Status / type",
  },
  { accessorKey: "summary", header: "Overview" },
];
export function Grid({
  data,
  select,
}: {
  data: Row[];
  select: (r: Row) => void;
}) {
  const t = useReactTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    autoResetPageIndex: false,
  });
  return (
    <section>
      <table>
        <thead>
          {t.getHeaderGroups().map((g) => (
            <tr key={g.id}>
              {g.headers.map((h) => (
                <th key={h.id}>
                  <button onClick={h.column.getToggleSortingHandler()}>
                    {String(h.column.columnDef.header)}
                    <ArrowUpDown />
                  </button>
                </th>
              ))}
              <th />
            </tr>
          ))}
        </thead>
        <tbody>
          {t.getRowModel().rows.map((r) => (
            <tr key={r.id}>
              {r.getVisibleCells().map((c) => (
                <td key={c.id}>
                  {flexRender(c.column.columnDef.cell, c.getContext())}
                </td>
              ))}
              <td>
                <button onClick={() => select(r.original)}>View</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {!data.length && (
        <p>No matching records. Try a different search or add a record.</p>
      )}
      <footer>
        {data.length} records{" "}
        <button
          disabled={!t.getCanPreviousPage()}
          onClick={() => t.previousPage()}
        >
          Previous
        </button>
        <button disabled={!t.getCanNextPage()} onClick={() => t.nextPage()}>
          Next
        </button>
      </footer>
    </section>
  );
}
