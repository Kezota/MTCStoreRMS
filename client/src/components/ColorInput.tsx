import { useState, type KeyboardEvent } from "react";
import {
  Popover,
  PopoverAnchor,
  PopoverContent,
} from "@/components/ui/popover";

interface ColorInputProps {
  id: string;
  value: string;
  options: string[];
  onChange: (value: string) => void;
  onKeyDown?: (e: KeyboardEvent<HTMLInputElement>) => void;
  enterKeyHint?: "next" | "done";
  className: string;
}

// Free text, with the colours used before as a floating pick list
export function ColorInput({
  value,
  options,
  onChange,
  ...input
}: ColorInputProps) {
  const [open, setOpen] = useState(false);
  const typed = value.trim().toLowerCase();
  const matches = options.filter((o) => {
    const color = o.toLowerCase();
    return color !== typed && color.includes(typed);
  });

  return (
    <Popover open={open && matches.length > 0}>
      <PopoverAnchor asChild>
        <input
          {...input}
          type="text"
          autoComplete="off"
          required
          placeholder="contoh: Hitam"
          value={value}
          onFocus={() => setOpen(true)}
          onClick={() => setOpen(true)}
          onBlur={() => setOpen(false)}
          onChange={(e) => {
            setOpen(true);
            onChange(e.target.value);
          }}
        />
      </PopoverAnchor>
      <PopoverContent
        align="start"
        className="max-h-44 w-[var(--radix-popover-trigger-width)] overflow-y-auto overscroll-contain p-1"
        onOpenAutoFocus={(e) => e.preventDefault()}
        onEscapeKeyDown={() => setOpen(false)}
      >
        {matches.map((color) => (
          <button
            key={color}
            type="button"
            // Keep the input focused so the list doesn't close before the tap
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              onChange(color);
              setOpen(false);
            }}
            className="block w-full rounded-sm px-2 py-1.5 text-left text-xs hover:bg-slate-100 active:bg-slate-100"
          >
            {color}
          </button>
        ))}
      </PopoverContent>
    </Popover>
  );
}
