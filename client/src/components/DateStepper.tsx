import { ChevronLeft, ChevronRight } from "lucide-react";
import { localDate } from "@/lib/utils";

const shift = (value: string, days: number) => {
  const d = new Date(`${value || localDate()}T00:00:00`);
  d.setDate(d.getDate() + days);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

const arrowClass =
  "flex min-h-9 w-11 shrink-0 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-700 active:bg-slate-100 disabled:opacity-40";

// A date field with one-tap "day before / day after" arrows
export const DateStepper = ({
  id,
  value,
  onChange,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
}) => (
  <div className="flex gap-1.5">
    <button
      type="button"
      aria-label="Mundur satu hari"
      onClick={() => onChange(shift(value, -1))}
      className={arrowClass}
    >
      <ChevronLeft className="h-5 w-5" />
    </button>
    <input
      id={id}
      type="date"
      required
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="min-h-9 min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-center text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
    />
    <button
      type="button"
      aria-label="Maju satu hari"
      disabled={value >= localDate()}
      onClick={() => onChange(shift(value, 1))}
      className={arrowClass}
    >
      <ChevronRight className="h-5 w-5" />
    </button>
  </div>
);
