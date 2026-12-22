import {
  useState,
  useEffect,
  useMemo,
  useCallback,
  type ComponentProps,
  type CSSProperties,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import { ChevronsUpDown, Plus, X } from "lucide-react";
import {
  useCreatePenjualanMutation,
  useUpdatePenjualanMutation,
} from "@/hooks/mutations/usePenjualanMutations";
import { useGetCustomers } from "@/hooks/queries/useCustomerQueries";
import type { PenjualanItem, InventoryItem } from "@/lib/types";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Popover,
  PopoverAnchor,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { LoadError } from "@/components/LoadError";
import { showToast } from "@/lib/toast";
import { DateStepper } from "@/components/DateStepper";
import {
  cn,
  brandLabelStyle,
  normalizeDateInput,
  localDate,
} from "@/lib/utils";
import { tone } from "@/lib/tones";

interface PenjualanFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  isEditMode: boolean;
  item?: PenjualanItem | null;
  inventoryOptions?: InventoryItem[];
  stockQuery: ComponentProps<typeof LoadError>["queries"][number];
  hideProfit?: boolean;
}

interface FormData {
  tanggal: string;
  inventoryId: number | null;
  customerId: number | null;
  customerNama: string;
  customerNomorHP: string;
  hargaJual: string;
  diskon: string;
  profit: string;
  metodeBayar: string;
  keterangan: string;
}

const STORAGE_KEY = "penjualan-form-draft";
// Only rescues a sale when the app was closed or reloaded halfway
const DRAFT_MAX_AGE_MS = 30 * 60 * 1000;

const readDraft = () => {
  try {
    const draft = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null");
    return Date.now() - draft?.savedAt < DRAFT_MAX_AGE_MS ? draft : null;
  } catch {
    return null;
  }
};

const labelClass = "block text-xs sm:text-sm font-medium text-slate-700 mb-1";
const fieldBase =
  "w-full min-h-9 md:min-h-0 py-1.5 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500";
const inputClass = `${fieldBase} px-3`;
const moneyInputClass = `${fieldBase} pl-10 pr-3`;
const triggerClass = `${inputClass} text-left flex items-center justify-between gap-2`;
const commandItemClass = "py-1.5";
const optionalButtonClass =
  "flex min-h-9 flex-1 items-center justify-center gap-1.5 rounded-lg border border-dashed border-slate-300 text-sm font-semibold text-slate-600 active:bg-slate-100";

const METODE_BAYAR_CHOICES = [
  { value: "CASH", label: "Cash" },
  { value: "TRANSFER_BNI", label: "TF BNI" },
  { value: "TRANSFER_BRI", label: "TF BRI" },
  { value: "TRANSFER_MANDIRI", label: "TF Mandiri" },
];

// On phones the keyboard's "next" key sends Enter, which would submit the
// form early. On touch devices move focus to the next field instead.
const focusNextFieldOnEnter = (e: KeyboardEvent<HTMLInputElement>) => {
  if (e.key !== "Enter" || e.nativeEvent.isComposing) return;
  if (!window.matchMedia("(pointer: coarse)").matches) return;
  const formEl = e.currentTarget.form;
  if (!formEl) return;
  e.preventDefault();
  const fields = Array.from(
    formEl.querySelectorAll<HTMLElement>("input, select, textarea"),
  ).filter(
    (el) => !(el as HTMLInputElement).disabled && el.offsetParent !== null,
  );
  const next = fields[fields.indexOf(e.currentTarget) + 1];
  if (next) next.focus();
  else e.currentTarget.blur();
};

export const PenjualanFormModal = ({
  isOpen,
  onClose,
  isEditMode,
  item,
  inventoryOptions = [],
  stockQuery,
  hideProfit = false,
}: PenjualanFormModalProps) => {
  const [form, setForm] = useState<FormData>({
    tanggal: "",
    inventoryId: null,
    customerId: null,
    customerNama: "",
    customerNomorHP: "",
    hargaJual: "",
    diskon: "",
    profit: "",
    metodeBayar: "CASH",
    keterangan: "",
  });

  const [noteShown, setNoteShown] = useState(false);
  const [phoneShown, setPhoneShown] = useState(false);
  const [searchInput, setSearchInput] = useState("");
  const [inventoryOpen, setInventoryOpen] = useState(false);
  const [customerMode, setCustomerMode] = useState<"existing" | "new">("new");
  const [customerSearchInput, setCustomerSearchInput] = useState("");
  const [diskonOpen, setDiskonOpen] = useState(false);

  const createMutation = useCreatePenjualanMutation();
  const updateMutation = useUpdatePenjualanMutation();

  // Start empty, or with the sale that was cut off by a reload
  useEffect(() => {
    if (isOpen && !isEditMode) {
      const draft = readDraft();
      setForm(
        draft?.form ?? {
          tanggal: localDate(),
          inventoryId: null,
          customerId: null,
          customerNama: "",
          customerNomorHP: "",
          hargaJual: "",
          diskon: "",
          profit: "",
          metodeBayar: "CASH",
          keterangan: "",
        },
      );
      setCustomerMode(draft?.customerMode ?? "new");
      setCustomerSearchInput("");
      setSearchInput("");
      setDiskonOpen(false);
      setNoteShown(false);
      setPhoneShown(false);

      // Closing the form in any way forgets it, so the next sale starts empty
      return () => localStorage.removeItem(STORAGE_KEY);
    }
  }, [isOpen, isEditMode]);

  // Initialize form when editing
  useEffect(() => {
    if (isOpen && isEditMode && item) {
      setForm({
        tanggal: item.tanggal.slice(0, 10),
        inventoryId: item.inventoryId,
        customerId: item.customerId ?? null,
        customerNama: item.customer?.nama || "",
        customerNomorHP: item.customer?.nomorHP || "",
        hargaJual: String(item.hargaJual ?? ""),
        diskon: item.diskon ? String(item.diskon) : "",
        profit: String(item.profit ?? ""),
        metodeBayar: item.metodeBayar || "CASH",
        keterangan: item.keterangan || "",
      });
      setCustomerMode(item.customerId ? "existing" : "existing");
      setCustomerSearchInput("");
      setSearchInput("");
    }
  }, [isOpen, isEditMode, item]);

  // Save draft to localStorage whenever form changes (only in create mode)
  useEffect(() => {
    if (!isEditMode && isOpen) {
      const hasData = form.inventoryId || form.customerNama || form.hargaJual;
      if (hasData) {
        localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({ form, customerMode, savedAt: Date.now() }),
        );
      }
    }
  }, [form, customerMode, isEditMode, isOpen]);

  // Format number to Rupiah display
  const formatToRupiah = useCallback((value: string): string => {
    const numbers = value.replace(/\D/g, "");
    return numbers.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  }, []);

  // Parse Rupiah display back to number
  const parseFromRupiah = useCallback((value: string): string => {
    return value.replace(/\./g, "");
  }, []);

  // Get selected inventory item for display
  const selectedInventory = useMemo(
    () => inventoryOptions.find((inv) => inv.id === form.inventoryId),
    [inventoryOptions, form.inventoryId],
  );

  const customerSearchValue = customerSearchInput.trim();
  const customerQueryParams = useMemo(() => {
    if (!customerSearchValue) {
      return { page: 1, limit: 20 };
    }

    if (/^\d+$/.test(customerSearchValue)) {
      return { page: 1, limit: 20, nomorHP: customerSearchValue };
    }

    return { page: 1, limit: 20, search: customerSearchValue };
  }, [customerSearchValue]);

  const { data: customerData } = useGetCustomers(customerQueryParams);
  const customerOptions = useMemo(
    () => customerData?.data || [],
    [customerData],
  );

  // Filter inventory options based on search with smart IMEI prioritization
  // Only show READY items (not TERJUAL)
  const filteredInventory = useMemo(() => {
    const readyItems = inventoryOptions.filter((inv) => inv.status === "READY");

    if (!searchInput.trim()) return readyItems;

    const search = searchInput.toLowerCase().trim();
    const filtered = readyItems.filter(
      (inv) =>
        inv.imei?.toLowerCase().includes(search) ||
        inv.namaHP?.toLowerCase().includes(search) ||
        inv.brand?.toLowerCase().includes(search),
    );

    // Sort: prioritize IMEI ending with search string
    return filtered.sort((a, b) => {
      const aImei = a.imei?.toLowerCase() || "";
      const bImei = b.imei?.toLowerCase() || "";
      const aEnds = aImei.endsWith(search);
      const bEnds = bImei.endsWith(search);

      if (aEnds && !bEnds) return -1;
      if (!aEnds && bEnds) return 1;
      return 0;
    });
  }, [inventoryOptions, searchInput]);

  const showNote = noteShown || !!form.keterangan;

  const calculatedProfit = useMemo(() => {
    if (!selectedInventory || !form.hargaJual) return 0;

    const hargaJual = parseFloat(parseFromRupiah(form.hargaJual));
    const diskon = form.diskon ? parseFloat(parseFromRupiah(form.diskon)) : 0;

    // Use modalFinal if available and not 0, otherwise use modalAwal
    let modal = 0;
    const modalFinalValue = selectedInventory.modalFinal
      ? parseFloat(String(selectedInventory.modalFinal))
      : null;
    const modalAwalValue = selectedInventory.modalAwal
      ? parseFloat(String(selectedInventory.modalAwal))
      : 0;

    // Prefer modalFinal if it's a valid number > 0, otherwise use modalAwal
    if (
      modalFinalValue !== null &&
      !isNaN(modalFinalValue) &&
      modalFinalValue > 0
    ) {
      modal = modalFinalValue;
    } else {
      modal = modalAwalValue;
    }

    // Profit = Harga Jual - Diskon - Modal
    return hargaJual - diskon - modal;
  }, [selectedInventory, form.hargaJual, form.diskon, parseFromRupiah]);

  // Update profit whenever it's calculated
  useEffect(() => {
    if (selectedInventory && form.hargaJual) {
      setForm((prev) => ({
        ...prev,
        profit: String(Math.round(calculatedProfit)),
      }));
    }
  }, [calculatedProfit, selectedInventory, form.hargaJual]);

  const handleSuccessfulSubmit = useCallback(() => {
    // Clear draft after successful submit
    localStorage.removeItem(STORAGE_KEY);
    onClose();
  }, [onClose]);

  const handleSubmitForm = useCallback(
    async (event: FormEvent) => {
      event.preventDefault();

      const hasExistingCustomer =
        customerMode === "existing" && !!form.customerId;
      const hasNewCustomer =
        customerMode === "new" && form.customerNama.trim().length > 0;

      // Customer is now optional
      // if (!hasExistingCustomer && !hasNewCustomer) {
      //   alert("Pilih customer atau isi nama customer baru");
      //   return;
      // }

      if (!form.inventoryId) {
        showToast.error("Pilih HP yang dijual dulu");
        return;
      }

      const normalizedTanggal =
        normalizeDateInput(form.tanggal) || form.tanggal;

      const baseData = {
        tanggal: normalizedTanggal,
        inventoryId: form.inventoryId,
        // When editing, null tells the server to clear what was emptied here
        customerId: hasExistingCustomer
          ? form.customerId
          : isEditMode && !hasNewCustomer
            ? null
            : undefined,
        customerNama: hasNewCustomer ? form.customerNama.trim() : undefined,
        customerNomorHP:
          hasNewCustomer && form.customerNomorHP.trim()
            ? form.customerNomorHP.trim()
            : undefined,
        hargaJual: parseFloat(parseFromRupiah(form.hargaJual)),
        diskon: form.diskon ? parseFloat(parseFromRupiah(form.diskon)) : null,
        profit: parseFloat(parseFromRupiah(form.profit)),
        metodeBayar: form.metodeBayar,
        keterangan: form.keterangan || null,
      };

      try {
        if (isEditMode && item) {
          await updateMutation.mutateAsync({
            id: item.id,
            payload: baseData,
          });
        } else {
          await createMutation.mutateAsync(baseData);
        }

        setForm({
          tanggal: "",
          inventoryId: null,
          customerId: null,
          customerNama: "",
          customerNomorHP: "",
          hargaJual: "",
          diskon: "",
          profit: "",
          metodeBayar: "CASH",
          keterangan: "",
        });
        setCustomerMode("existing");
        setCustomerSearchInput("");
        setSearchInput("");
        handleSuccessfulSubmit();
      } catch (error) {
        console.error("Error submitting form:", error);
      }
    },
    [
      form,
      isEditMode,
      item,
      createMutation,
      updateMutation,
      parseFromRupiah,
      customerMode,
      handleSuccessfulSubmit,
    ],
  );

  const isLoading = createMutation.isPending || updateMutation.isPending;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent
        style={{ "--form": "#047857" } as CSSProperties}
        // Focus the popup itself, so the close button isn't ringed on open
        onOpenAutoFocus={(e) => {
          e.preventDefault();
          (e.currentTarget as HTMLElement).focus();
        }}
        className="flex w-[calc(100%-1.5rem)] max-h-[90dvh] sm:max-h-[90vh] flex-col gap-0 overflow-hidden rounded-xl border p-0 max-w-lg sm:max-w-3xl [&>button:last-child]:hidden"
      >
        <DialogHeader className="flex-row items-center justify-between gap-2 space-y-0 px-4 sm:px-6 py-2 sm:py-3 bg-emerald-700 text-white text-left flex-shrink-0">
          <DialogTitle className="text-base sm:text-lg">
            {isEditMode ? "Edit Penjualan" : "Tambah Penjualan"}
          </DialogTitle>
          <DialogClose
            aria-label="Tutup"
            className="-mr-2 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-white/80 hover:bg-white/15 hover:text-white active:bg-white/25 focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <X className="h-5 w-5" />
          </DialogClose>
        </DialogHeader>

        <form
          onSubmit={handleSubmitForm}
          className="flex flex-col flex-1 min-h-0 overflow-hidden"
        >
          <div className="overflow-y-auto overscroll-contain flex-1">
            {/* 1. HP yang dijual, on its own tinted band */}
            <div className="border-b border-emerald-100 bg-emerald-50 px-3 py-3 sm:px-6 sm:py-4">
              <label className={labelClass}>HP yang dijual</label>
              <Popover open={inventoryOpen} onOpenChange={setInventoryOpen}>
                <PopoverTrigger asChild>
                  <button
                    type="button"
                    className={cn(triggerClass, "min-h-10 md:min-h-10")}
                  >
                    {selectedInventory ? (
                      <>
                        <span className="min-w-0">
                          <span className="flex items-center gap-2">
                            <span
                              className="shrink-0 rounded px-1.5 py-0.5 text-[11px] font-semibold"
                              style={brandLabelStyle(selectedInventory.brand)}
                            >
                              {selectedInventory.brand}
                            </span>
                            <span className="font-semibold text-slate-900 break-words">
                              {selectedInventory.namaHP}
                            </span>
                          </span>
                          <span className="mt-0.5 block text-xs text-slate-600">
                            IMEI{" "}
                            <span className="font-mono">
                              {selectedInventory.imei}
                            </span>
                            {selectedInventory.warna
                              ? ` • ${selectedInventory.warna}`
                              : ""}
                          </span>
                        </span>
                        <span className="shrink-0 text-xs font-semibold text-blue-600">
                          Ganti
                        </span>
                      </>
                    ) : (
                      <>
                        <span className="truncate text-slate-500">
                          Ketik IMEI atau nama HP...
                        </span>
                        <ChevronsUpDown className="h-4 w-4 shrink-0 opacity-50" />
                      </>
                    )}
                  </button>
                </PopoverTrigger>
                <PopoverContent
                  side="bottom"
                  className="w-[var(--radix-popover-trigger-width)] p-0"
                  align="start"
                >
                  <Command shouldFilter={false}>
                    <CommandInput
                      className="h-9"
                      placeholder="Cari IMEI, Nama HP, atau Brand..."
                      value={searchInput}
                      onValueChange={setSearchInput}
                      autoComplete="off"
                    />
                    <CommandList className="max-h-48">
                      {/* An empty list must not look like "sold out" when it never loaded */}
                      {stockQuery.data ? (
                        <CommandEmpty>
                          Tidak ada HP yang ditemukan.
                        </CommandEmpty>
                      ) : stockQuery.error ? (
                        <LoadError queries={[stockQuery]} />
                      ) : (
                        <p className="py-6 text-center text-sm">Memuat HP...</p>
                      )}
                      <CommandGroup>
                        {filteredInventory.map((inv) => (
                          <CommandItem
                            key={inv.id}
                            value={String(inv.id)}
                            onSelect={() => {
                              setForm({ ...form, inventoryId: inv.id });
                              setInventoryOpen(false);
                              setSearchInput("");
                            }}
                            className={commandItemClass}
                          >
                            <div className="flex flex-col text-xs leading-tight">
                              <div className="font-medium">
                                {inv.imei} - {inv.namaHP}
                              </div>
                              <div className="text-slate-500 text-[11px]">
                                {inv.brand} • {inv.warna || "Tanpa warna"}
                              </div>
                            </div>
                          </CommandItem>
                        ))}
                      </CommandGroup>
                    </CommandList>
                  </Command>
                </PopoverContent>
              </Popover>
            </div>

            {/* One field per row on a phone, two on a laptop. Optional fields open
                next to the field they belong to (below it on a phone). */}
            <div className="grid grid-cols-1 gap-x-6 gap-y-3 px-3 py-3 sm:grid-cols-2 sm:gap-y-5 sm:px-6 sm:py-5">
              {/* 2. Harga */}
              <div className="min-w-0">
                <div className="grid gap-x-2 gap-y-3 sm:grid-flow-col sm:auto-cols-fr">
                  <div className="min-w-0">
                    <div className="flex items-end justify-between gap-2">
                      <label
                        htmlFor="penjualan-harga-jual"
                        className={labelClass}
                      >
                        Harga Jual
                      </label>
                      {!(diskonOpen || form.diskon) && (
                        <button
                          type="button"
                          onClick={() => setDiskonOpen(true)}
                          className="mb-1 text-xs font-semibold text-blue-600"
                        >
                          + Diskon
                        </button>
                      )}
                    </div>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-slate-500 pointer-events-none">
                        Rp
                      </span>
                      <input
                        id="penjualan-harga-jual"
                        type="text"
                        inputMode="numeric"
                        autoComplete="off"
                        enterKeyHint="next"
                        onKeyDown={focusNextFieldOnEnter}
                        required
                        placeholder="contoh: 2.500.000"
                        value={formatToRupiah(form.hargaJual)}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            hargaJual: e.target.value,
                          })
                        }
                        className={cn(
                          moneyInputClass,
                          "text-lg font-bold tabular-nums sm:h-10",
                        )}
                      />
                    </div>
                  </div>
                  {(diskonOpen || form.diskon) && (
                    <div className="min-w-0">
                      <label htmlFor="penjualan-diskon" className={labelClass}>
                        Diskon
                      </label>
                      <div className="relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-slate-500 pointer-events-none">
                          Rp
                        </span>
                        <input
                          id="penjualan-diskon"
                          type="text"
                          inputMode="numeric"
                          autoComplete="off"
                          enterKeyHint="next"
                          onKeyDown={focusNextFieldOnEnter}
                          placeholder="0"
                          value={formatToRupiah(form.diskon)}
                          onChange={(e) =>
                            setForm({
                              ...form,
                              diskon: e.target.value,
                            })
                          }
                          className={cn(moneyInputClass, "sm:h-10")}
                        />
                      </div>
                    </div>
                  )}
                </div>

                {!hideProfit && selectedInventory && form.hargaJual && (
                  <div
                    className={cn(
                      "mt-2 text-sm font-semibold",
                      calculatedProfit > 0 && "text-green-600",
                      calculatedProfit < 0 && "text-red-600",
                      calculatedProfit === 0 && "text-slate-600",
                    )}
                  >
                    {calculatedProfit < 0 ? "Rugi" : "Profit"}: Rp{" "}
                    {formatToRupiah(form.profit)}
                  </div>
                )}
              </div>

              {/* 3. Metode Bayar */}
              <div className="min-w-0">
                <span className={labelClass}>Bayar pakai</span>
                <div
                  role="radiogroup"
                  aria-label="Metode Bayar"
                  className="grid grid-cols-4 gap-1.5 sm:grid-cols-[1fr_1fr_1fr_1.3fr]"
                >
                  {METODE_BAYAR_CHOICES.map((choice) => {
                    const active = form.metodeBayar === choice.value;
                    return (
                      <button
                        key={choice.value}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() =>
                          setForm({ ...form, metodeBayar: choice.value })
                        }
                        className={cn(
                          "min-h-9 sm:min-h-10 rounded-lg border px-1 text-xs sm:text-sm font-semibold transition",
                          tone(active),
                        )}
                      >
                        {choice.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Tanggal (defaults to today) */}
              <div className="min-w-0">
                <label htmlFor="penjualan-tanggal" className={labelClass}>
                  Tanggal
                </label>
                <DateStepper
                  id="penjualan-tanggal"
                  value={form.tanggal}
                  onChange={(tanggal) =>
                    setForm((prev) => ({ ...prev, tanggal }))
                  }
                />
              </div>

              {/* 4. Customer: a new one by default, or pick a match */}
              <div className="min-w-0">
                <div className="flex items-end justify-between gap-2">
                  <label
                    htmlFor="penjualan-customer-nama"
                    className={labelClass}
                  >
                    Nama customer{" "}
                    <span className="font-normal text-slate-500">
                      (opsional)
                    </span>
                  </label>
                  {!form.customerId && !phoneShown && !form.customerNomorHP && (
                    <button
                      type="button"
                      onClick={() => setPhoneShown(true)}
                      className="mb-1 text-xs font-semibold text-blue-600"
                    >
                      + No. HP
                    </button>
                  )}
                </div>
                <div className="grid gap-x-2 gap-y-1.5 sm:grid-flow-col sm:auto-cols-fr">
                  <Popover
                    open={
                      !form.customerId &&
                      customerSearchValue.length >= 2 &&
                      customerOptions.length > 0
                    }
                    onOpenChange={(open) => !open && setCustomerSearchInput("")}
                  >
                    <PopoverAnchor asChild>
                      <input
                        id="penjualan-customer-nama"
                        type="text"
                        autoComplete="off"
                        autoCapitalize="words"
                        enterKeyHint="next"
                        onKeyDown={focusNextFieldOnEnter}
                        placeholder="Ketik nama customer"
                        value={form.customerNama}
                        onChange={(e) => {
                          const nama = e.target.value;
                          // Typing again means "not that person": back to a new one
                          setCustomerMode("new");
                          setCustomerSearchInput(nama);
                          setForm((prev) => ({
                            ...prev,
                            customerNama: nama,
                            customerNomorHP: prev.customerId
                              ? ""
                              : prev.customerNomorHP,
                            customerId: null,
                          }));
                        }}
                        className={cn(inputClass, "md:min-h-9")}
                      />
                    </PopoverAnchor>
                    <PopoverContent
                      side="bottom"
                      align="start"
                      className="w-[var(--radix-popover-trigger-width)] min-w-64 p-1"
                      // Keep typing in the name field while the list is open
                      onOpenAutoFocus={(e) => e.preventDefault()}
                    >
                      <div className="max-h-48 overflow-y-auto overscroll-contain">
                        <button
                          type="button"
                          // Keeps the typed name and closes the list
                          onClick={() => setCustomerSearchInput("")}
                          className="flex w-full items-center gap-1.5 rounded-sm border-b border-slate-100 px-2 py-2 text-left text-xs font-semibold text-blue-600 active:bg-slate-100"
                        >
                          <Plus className="h-3.5 w-3.5 shrink-0" />
                          <span className="break-words">
                            Tambah baru: {form.customerNama.trim()}
                          </span>
                        </button>
                        {customerOptions.map((cust) => (
                          <button
                            key={cust.id}
                            type="button"
                            onClick={() => {
                              setCustomerMode("existing");
                              setCustomerSearchInput("");
                              setForm((prev) => ({
                                ...prev,
                                customerId: cust.id,
                                customerNama: cust.nama,
                                customerNomorHP: cust.nomorHP || "",
                              }));
                            }}
                            className="block w-full rounded-sm px-2 py-1.5 text-left text-xs leading-tight hover:bg-slate-100 active:bg-slate-100"
                          >
                            <span className="block font-medium break-words">
                              {cust.nama}
                            </span>
                            <span className="block text-[11px] text-slate-500">
                              {cust.nomorHP || "Tanpa nomor"}
                            </span>
                          </button>
                        ))}
                        {customerOptions.length >= 20 && (
                          <p className="px-2 py-1.5 text-[11px] text-slate-500">
                            Masih ada lagi, ketik nama lebih lengkap
                          </p>
                        )}
                      </div>
                    </PopoverContent>
                  </Popover>
                  {!form.customerId &&
                    (phoneShown || !!form.customerNomorHP) && (
                      <input
                        aria-label="Nomor HP customer"
                        type="tel"
                        inputMode="tel"
                        autoComplete="off"
                        enterKeyHint="next"
                        onKeyDown={focusNextFieldOnEnter}
                        placeholder="Nomor HP"
                        value={form.customerNomorHP}
                        onChange={(e) =>
                          setForm((prev) => ({
                            ...prev,
                            customerNomorHP: e.target.value,
                          }))
                        }
                        className={cn(inputClass, "md:min-h-9")}
                      />
                    )}
                </div>
                {form.customerId && (
                  <p className="mt-1.5 text-xs font-medium text-emerald-700">
                    Customer lama dipilih
                    {form.customerNomorHP ? ` • ${form.customerNomorHP}` : ""}
                  </p>
                )}
              </div>

              {!showNote && (
                <button
                  type="button"
                  onClick={() => setNoteShown(true)}
                  className={cn(optionalButtonClass, "w-full sm:col-span-2")}
                >
                  <Plus className="h-4 w-4" />
                  Catatan
                </button>
              )}

              {/* 5. Lain-lain */}
              {showNote && (
                <div className="min-w-0 sm:col-span-2">
                  <label htmlFor="penjualan-keterangan" className={labelClass}>
                    Keterangan{" "}
                    <span className="font-normal text-slate-500">
                      (opsional)
                    </span>
                  </label>
                  <input
                    id="penjualan-keterangan"
                    type="text"
                    enterKeyHint="done"
                    value={form.keterangan}
                    onChange={(e) =>
                      setForm({ ...form, keterangan: e.target.value })
                    }
                    placeholder="contoh: DP 500rb, sisa minggu depan"
                    className={inputClass}
                  />
                </div>
              )}
            </div>
          </div>

          {/* Footer - stays visible at the bottom */}
          <div className="grid grid-cols-[1fr_2fr] gap-2 px-3 py-2 border-t border-slate-200 bg-slate-50 flex-shrink-0 sm:flex sm:justify-end sm:px-6 sm:py-3">
            <button
              type="button"
              onClick={onClose}
              className="min-h-10 sm:min-h-0 px-4 py-2 bg-white border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 active:bg-slate-100 text-sm font-medium"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="min-h-10 sm:min-h-0 px-4 py-2 bg-emerald-700 text-white rounded-lg hover:bg-emerald-800 active:bg-emerald-900 text-sm font-semibold shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? "Menyimpan..." : "Simpan"}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
