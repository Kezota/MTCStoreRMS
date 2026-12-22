import * as React from "react"
import { Columns3 } from "lucide-react"
import { Popover, PopoverContent, PopoverTrigger } from "./popover"

const read = (key: string): string[] => {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(key) ?? "[]")
    return Array.isArray(saved) ? saved.filter((v) => typeof v === "string") : []
  } catch {
    return []
  }
}

// Excel-like "hide / unhide columns". Columns are read from the table's own
// header, so every table gets it; the choice is remembered on this device.
export function useColumnToggle(
  scrollRef: React.RefObject<HTMLDivElement | null>,
  enabled: boolean
) {
  const id = React.useId()
  const storageKey = `hidden-columns:${window.location.pathname}`
  const [hidden, setHidden] = React.useState<string[]>(() => read(storageKey))
  const [labels, setLabels] = React.useState<string[]>([])

  React.useLayoutEffect(() => {
    if (!enabled) return
    const found = Array.from(
      scrollRef.current?.querySelectorAll("thead tr:first-child > th") ?? [],
      (th) => th.textContent?.trim() ?? ""
    )
    setLabels((prev) => (prev.join("|") === found.join("|") ? prev : found))
  })

  if (!enabled) return { id: undefined, control: null }

  const toggle = (label: string) => {
    const next = hidden.includes(label)
      ? hidden.filter((l) => l !== label)
      : [...hidden, label]
    setHidden(next)
    localStorage.setItem(storageKey, JSON.stringify(next))
  }

  const hiddenHere = labels.filter((l) => l && hidden.includes(l))
  const css = labels
    .map((label, i) =>
      label && hidden.includes(label)
        ? `[data-cols="${id}"] tr > :nth-child(${i + 1}):not([colspan]) { display: none }`
        : ""
    )
    .join("")

  const control = (
    <div className="flex h-8 shrink-0 items-center justify-end border-t border-slate-100 px-1">
      <style>{css}</style>
      <Popover>
        <PopoverTrigger asChild>
          <button
            type="button"
            className="flex h-7 items-center gap-1 rounded-md px-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 active:bg-slate-200"
          >
            <Columns3 className="h-3.5 w-3.5" />
            Kolom
            {hiddenHere.length > 0 && ` (${hiddenHere.length} disembunyikan)`}
          </button>
        </PopoverTrigger>
        <PopoverContent side="top" align="end" className="max-h-72 w-48 overflow-y-auto p-1">
          {labels.filter(Boolean).map((label) => (
            <label
              key={label}
              className="flex cursor-pointer items-center gap-2 rounded-sm px-2 py-1.5 text-xs hover:bg-slate-100"
            >
              <input
                type="checkbox"
                className="h-4 w-4"
                checked={!hidden.includes(label)}
                // Keep at least one column on screen
                disabled={
                  !hidden.includes(label) &&
                  hiddenHere.length >= labels.filter(Boolean).length - 1
                }
                onChange={() => toggle(label)}
              />
              {label}
            </label>
          ))}
        </PopoverContent>
      </Popover>
    </div>
  )

  return { id, control }
}
