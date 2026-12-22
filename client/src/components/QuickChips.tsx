import { cn } from "@/lib/utils";

export interface Chip {
  key: string;
  label: string;
  active: boolean;
  // Fill color when selected
  color: string;
  // For light fills where white text would be unreadable
  darkText?: boolean;
  onClick: () => void;
}

// One-thumb filters for phones: a single row that scrolls sideways
export const QuickChips = ({ chips }: { chips: Chip[] }) => (
  <div className="md:hidden flex shrink-0 gap-1.5 overflow-x-auto [scrollbar-width:none]">
    {chips.map((chip) => (
      <button
        key={chip.key}
        type="button"
        aria-pressed={chip.active}
        onClick={chip.onClick}
        style={
          chip.active
            ? { backgroundColor: chip.color, borderColor: chip.color }
            : undefined
        }
        className={cn(
          "flex h-8 shrink-0 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold",
          chip.active ? (chip.darkText ? "text-slate-900" : "text-white") : "border-slate-200 bg-white text-slate-700",
        )}
      >
        {!chip.active && (
          <span
            className="h-2 w-2 rounded-full"
            style={{ backgroundColor: chip.color }}
          />
        )}
        {chip.label}
      </button>
    ))}
  </div>
);
