import { useEffect, useId, useRef, type ReactNode } from "react";
import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  ShoppingBag,
  FileText,
  Users,
  Box,
  Wallet,
  Calculator,
  ClipboardList,
  Printer,
  Cable,
  Scale,
  SlidersHorizontal,
  Wrench,
  Receipt,
  ArrowRightLeft,
  Landmark,
  HandCoins,
  CalendarDays,
  ChartColumn,
  Flag,
  Settings,
  Import,
  HardDrive,
  Activity,
  type LucideIcon,
} from "lucide-react";
import { groups, options } from "./schema";
import type { Row } from "./domain";
const icons: Record<string, LucideIcon> = {
  Dashboard: LayoutDashboard,
  Orders: ShoppingBag,
  Quotes: FileText,
  Customers: Users,
  Products: Box,
  Payments: Wallet,
  Calculator,
  Estimates: ClipboardList,
  Jobs: Activity,
  Spools: Cable,
  Usage: Scale,
  Adjustments: SlidersHorizontal,
  Printers: Printer,
  Service: Wrench,
  Expenses: Receipt,
  "Cash flow": ArrowRightLeft,
  Capital: Landmark,
  Financing: HandCoins,
  Installments: CalendarDays,
  Reports: ChartColumn,
  Milestones: Flag,
  Settings,
  Migration: Import,
  Recovery: HardDrive,
};
export const names: Record<string, string> = {
  Jobs: "Print jobs",
  Spools: "Filament stock",
  Usage: "Material usage",
  Service: "Maintenance",
  Quotes: "Quotations",
  Calculator: "Cost calculator",
  Recovery: "Backups",
  Migration: "Workbook import",
};
export function Navigation({
  page,
  welcome,
}: {
  page: string;
  welcome: () => void;
}) {
  return (
    <>
      <button
        className="brand"
        aria-label="Welcome screen"
        title="Welcome screen"
        onClick={welcome}
      >
        <img alt="" className="dark" src="/dark.png" />
        <img alt="" className="light" src="/light.png" />
        <div>
          COREFORM<small>STUDIO</small>
        </div>
      </button>
      <div className="routes">
        {Object.entries(groups).map(([group, items]) => (
          <nav key={group} aria-label={group}>
            <small>{group}</small>
            {items.map((k) => {
              const Icon = icons[k];
              return (
                <NavLink
                  key={k}
                  aria-label={names[k] || k}
                  title={names[k] || k}
                  className={page === k ? "chosen" : ""}
                  to={"/" + k}
                >
                  <Icon />
                  <span>{names[k] || k}</span>
                </NavLink>
              );
            })}
          </nav>
        ))}
      </div>
    </>
  );
}
export function Modal({
  children,
  close,
  label,
  className = "",
}: {
  children: ReactNode;
  close: () => void;
  label: string;
  className?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    if (el.showModal) el.showModal();
    else el.open = true;
    return () => el.close?.();
  }, []);
  return (
    <dialog
      ref={ref}
      className={className}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      aria-label={label}
    >
      {children}
    </dialog>
  );
}
export function Meter({
  value,
  max = 100,
  label,
}: {
  value: number;
  max?: number;
  label: string;
}) {
  const percent = max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0;
  return (
    <div
      className="track"
      role="meter"
      aria-label={label}
      aria-valuenow={Math.round(percent)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <i style={{ width: percent + "%" }} />
    </div>
  );
}
export function StateTag({ text }: { text: string }) {
  const tone = /failed|overdue|empty|cancelled|rejected/i.test(text)
    ? "bad"
    : /completed|delivered|paid in full|operational|in stock/i.test(text)
      ? "good"
      : /printing|low stock|pending|queued|paused/i.test(text)
        ? "attention"
        : "";
  return <span className={"state " + tone}>{text}</span>;
}
export function Timeline({ record }: { record: Row }) {
  const order = record.kind === "Orders";
  const stages = order
    ? options.Orders.split("|").slice(0, -1)
    : ["Scheduled", "Queued", "Printing", "Completed"];
  const index = stages.indexOf(record.status);
  return (
    <div className="timeline">
      <StateTag text={record.status} />
      {index >= 0 && (
        <div className="steps" aria-label="Workflow stage">
          {stages.map((s, i) => (
            <span key={s} title={s} className={i <= index ? "past" : ""} />
          ))}
        </div>
      )}
    </div>
  );
}
const shades: Record<string, string> = {
  black: "#28292b",
  white: "#eee",
  gray: "#909398",
  grey: "#909398",
  yellow: "#ffd400",
  red: "#d64537",
  blue: "#4788da",
  green: "#52a663",
  orange: "#f28a2a",
  pink: "#ee94c4",
  purple: "#9366c4",
  silver: "#c1c3c6",
  gold: "#b88d38",
  brown: "#936547",
  clear: "#cbd2d6",
};
export function filamentColor(color: string) {
  const name = color?.trim().toLowerCase();
  return shades[name] || (/^#[0-9a-f]{6}$/.test(name) ? name : undefined);
}
export function Spool({ color = "Yellow" }: { color?: string }) {
  const uid = useId().replaceAll(":", "");
  const thread = filamentColor(color) || "#8d9094";
  return (
    <svg className="reel" viewBox="0 0 180 155" aria-hidden="true">
      <defs>
        <linearGradient id={uid + "f"} x1=".12" x2=".65" y1=".05" y2="1">
          <stop stopColor="#85878a" />
          <stop offset=".28" stopColor="#36373b" />
          <stop offset="1" stopColor="#101114" />
        </linearGradient>
        <linearGradient id={uid + "s"} x1="0" x2=".27" y1=".15" y2="1">
          {["#1119", "#fff5", "#fff0", "#0002", "#000b"].map((v, i) => (
            <stop key={v} offset={i / 4} stopColor={v} />
          ))}
        </linearGradient>
      </defs>
      <g transform="rotate(-19 90 78)">
        {[137, 131].map((x) => (
          <ellipse
            key={x}
            cx={x}
            cy={78}
            rx="34"
            ry="65"
            fill={"url(#" + uid + "f)"}
            stroke="#666"
          />
        ))}
        <path d="M44 24H130A29 54 0 0 1 130 132H44Z" fill={thread} />
        {Array.from({ length: 37 }, (_, i) => (
          <path
            key={i}
            d={"M" + (44 + i * 2.35) + " 24a29 54 0 0 1 0 108"}
            fill="none"
            stroke="#0004"
            strokeWidth=".8"
          />
        ))}
        <path
          d="M44 24H130A29 54 0 0 1 130 132H44Z"
          fill={"url(#" + uid + "s)"}
        />
        {[54, 48].map((x) => (
          <ellipse
            key={x}
            cx={x}
            cy={78}
            rx="34"
            ry="65"
            fill={"url(#" + uid + "f)"}
            stroke="#707277"
          />
        ))}
        <ellipse
          cx="48"
          cy="78"
          rx="28"
          ry="56"
          fill="none"
          stroke="#111"
          strokeWidth="3"
        />
        <g transform="translate(48 78) scale(.51 1)">
          {[0, 60, 120, 180, 240, 300].map((a) => (
            <rect
              key={a}
              transform={"rotate(" + a + ")"}
              x="-11"
              y="-49"
              width="22"
              height="22"
              rx="7"
              fill="#101114"
              stroke="#626364"
            />
          ))}
          <circle r="18" fill="#0b0b0b" stroke="#888" strokeWidth="2" />
        </g>
      </g>
    </svg>
  );
}
