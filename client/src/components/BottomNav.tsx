import { Link, useLocation } from "react-router-dom";
import {
  BarChart3,
  ClipboardCheck,
  Package,
  ShoppingCart,
  UserCog,
  Users,
  type LucideIcon,
} from "lucide-react";

// Keyed by the last part of the path, so admin and staff share the icons
const ICONS: Record<string, LucideIcon> = {
  inventory: Package,
  penjualan: ShoppingCart,
  laporan: BarChart3,
  "stock-opname": ClipboardCheck,
  customers: Users,
  staff: UserCog,
};

interface BottomNavProps {
  links: { name: string; path: string }[];
}

export const BottomNav = ({ links }: BottomNavProps) => {
  const location = useLocation();

  return (
    <nav
      aria-label="Menu utama"
      className="md:hidden fixed inset-x-0 bottom-0 z-40 flex border-t border-gray-200 bg-white pb-[env(safe-area-inset-bottom)] shadow-[0_-1px_4px_rgba(0,0,0,0.05)]"
    >
      {links.map((link) => {
        const isActive = location.pathname === link.path;
        const Icon = ICONS[link.path.split("/").pop() ?? ""] ?? Package;
        return (
          <Link
            key={link.path}
            to={link.path}
            aria-current={isActive ? "page" : undefined}
            className={`flex h-14 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 text-[10px] transition active:bg-gray-100 ${
              isActive
                ? "font-semibold text-blue-600"
                : "font-medium text-gray-500"
            }`}
          >
            <Icon className="h-5 w-5" />
            <span className="max-w-full truncate">
              {link.name === "Stock Opname" ? "Opname" : link.name}
            </span>
          </Link>
        );
      })}
    </nav>
  );
};
