import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  BarChart3,
  ClipboardCheck,
  History,
  Menu,
  Package,
  Plus,
  ReceiptText,
  UserCog,
  Users,
  type LucideIcon,
} from "lucide-react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

// Keyed by the last part of the path, so admin and staff share icons
const META: Record<string, { icon: LucideIcon; label: string; on: string }> = {
  inventory: { icon: Package, label: "Stok", on: "text-blue-700 bg-blue-100" },
  penjualan: { icon: ReceiptText, label: "Penjualan", on: "text-emerald-700 bg-emerald-100" },
  customers: { icon: Users, label: "Customer", on: "text-violet-700 bg-violet-100" },
  laporan: { icon: BarChart3, label: "Laporan", on: "text-amber-700 bg-amber-100" },
  "stock-opname": { icon: ClipboardCheck, label: "Opname", on: "text-teal-700 bg-teal-100" },
  staff: { icon: UserCog, label: "Staff", on: "text-slate-800 bg-slate-200" },
  riwayat: { icon: History, label: "Riwayat", on: "text-cyan-800 bg-cyan-100" },
};
const MAIN = ["inventory", "penjualan", "laporan"];

const keyOf = (path: string) => path.split("/").pop() ?? "";

const itemClass =
  "flex h-14 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 text-[10px] active:bg-gray-100";

export const BottomNav = ({
  links,
}: {
  links: { name: string; path: string }[];
}) => {
  const { pathname } = useLocation();
  const [moreOpen, setMoreOpen] = useState(false);

  const find = (key: string) => links.find((l) => keyOf(l.path) === key);
  const main = MAIN.flatMap((key) => find(key) ?? []);
  const rest = links.filter((l) => !MAIN.includes(keyOf(l.path)));
  const sellPath = find("penjualan")?.path;

  const renderLink = (link: { name: string; path: string }) => {
    const meta = META[keyOf(link.path)];
    if (!meta) return null;
    const active = pathname === link.path;
    const Icon = meta.icon;
    return (
      <Link
        key={link.path}
        to={link.path}
        onClick={() => setMoreOpen(false)}
        aria-current={active ? "page" : undefined}
        className={`${itemClass} ${active ? `font-semibold ${meta.on}` : "font-medium text-gray-500"}`}
      >
        <Icon className="h-5 w-5" />
        <span className="max-w-full truncate">{meta.label}</span>
      </Link>
    );
  };

  return (
    <nav
      aria-label="Menu utama"
      className="md:hidden fixed inset-x-0 bottom-0 z-40 flex items-center border-t border-gray-200 bg-white pb-[env(safe-area-inset-bottom)]"
    >
      {main.slice(0, 2).map(renderLink)}
      {sellPath && (
        <Link
          to={`${sellPath}?jual=1`}
          className="mx-1 flex h-11 shrink-0 items-center gap-1 rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white active:bg-emerald-800"
        >
          <Plus className="h-5 w-5" />
          Jual
        </Link>
      )}
      {main.slice(2).map(renderLink)}
      {rest.length === 1 && renderLink(rest[0])}
      {rest.length > 1 && (
        <Popover open={moreOpen} onOpenChange={setMoreOpen}>
          <PopoverTrigger asChild>
            <button
              type="button"
              className={`${itemClass} font-medium ${rest.some((l) => l.path === pathname) ? "text-blue-600" : "text-gray-500"}`}
            >
              <Menu className="h-5 w-5" />
              <span>Lainnya</span>
            </button>
          </PopoverTrigger>
          <PopoverContent side="top" align="end" className="flex w-64 p-1">
            {rest.map(renderLink)}
          </PopoverContent>
        </Popover>
      )}
    </nav>
  );
};
