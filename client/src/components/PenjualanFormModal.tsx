import {
  useState,
  useEffect,
  useMemo,
  useCallback,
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
import { cn, getBrandColor, normalizeDateInput, localDate } from "@/lib/utils";

interface PenjualanFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  isEditMode: boolean;
  item?: PenjualanItem | null;
  inventoryOptions?: InventoryItem[];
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

const labelClass = "block text-xs sm:text-sm font-medium text-slate-700 mb-1";
const fieldBase =
  "w-full min-h-9 md:min-h-0 py-1.5 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500";
const inputClass = `${fieldBase} px-3`;
const moneyInputClass = `${fieldBase} pl-10 pr-3`;
const triggerClass = `${inputClass} text-left flex items-center justify-between gap-2`;
const commandItemClass = "py-3 md:py-1.5";
const sectionTitleClass = "text-xs sm:text-sm font-semibold text-slate-800";

const METODE_BAYAR_CHOICES = [
  { value: "CASH", label: "Cash", on: "border-green-700 bg-green-700", off: "border-green-200 bg-green-50 text-green-800" },
  { value: "TRANSFER_BNI", label: "TF BNI", on: "border-orange-700 bg-orange-700", off: "border-orange-200 bg-orange-50 text-orange-800" },
  { value: "TRANSFER_BRI", label: "TF BRI", on: "border-blue-700 bg-blue-700", off: "border-blue-200 bg-blue-50 text-blue-800" },
  { value: "TRANSFER_MANDIRI", label: "TF Mandiri", on: "border-violet-700 bg-violet-700", off: "border-violet-200 bg-violet-50 text-violet-800" },
];

// One-tap price suggestions: what the shop paid plus this much
const MARGINS = [100_000, 200_000, 300_000];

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

  const [brandPick, setBrandPick] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [customerMode, setCustomerMode] = useState<"existing" | "new">("new");
  const [customerOpen, setCustomerOpen] = useState(false);
  const [customerSearchInput, setCustomerSearchInput] = useState("");
  const [diskonOpen, setDiskonOpen] = useState(false);

  const createMutation = useCreatePenjualanMutation();
  const updateMutation = useUpdatePenjualanMutation();

  // Load draft from localStorage on mount
  useEffect(() => {
    if (isOpen && !isEditMode) {
      const savedDraft = localStorage.getItem(STORAGE_KEY);
      if (savedDraft) {
        try {
          const draft = JSON.parse(savedDraft);
          setForm(draft.form);
          setCustomerMode(draft.customerMode || "new");
        } catch {
          // If parsing fails, use default
          setForm({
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
          });
          setCustomerMode("new");
        }
      } else {
        setForm({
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
        });
        setCustomerMode("new");
      }
      setCustomerSearchInput("");
      setSearchInput("");
      setDiskonOpen(false);
      setBrandPick("");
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
          JSON.stringify({ form, customerMode }),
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

  const selectedCustomer = useMemo(
    () => customerOptions.find((cust) => cust.id === form.customerId),
    [customerOptions, form.customerId],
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

  const readyBrands = useMemo(
    () =>
      [
        ...new Set(
          inventoryOptions
            .filter((inv) => inv.status === "READY")
            .map((inv) => inv.brand),
        ),
      ].sort(),
    [inventoryOptions],
  );
  const shownInventory = brandPick
    ? filteredInventory.filter((inv) => inv.brand === brandPick)
    : filteredInventory;
  const selectedModal =
    Number(selectedInventory?.modalFinal) ||
    Number(selectedInventory?.modalAwal) ||
    0;

  // Calculate profit automatically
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
        alert("Silakan pilih inventory");
        return;
      }

      const normalizedTanggal =
        normalizeDateInput(form.tanggal) || form.tanggal;

      const baseData = {
        tanggal: normalizedTanggal,
        inventoryId: form.inventoryId,
        customerId: hasExistingCustomer ? form.customerId : undefined,
        customerNama: hasNewCustomer ? form.customerNama.trim() : undefined,
        customerNomorHP:
          hasNewCustomer && form.customerNomorHP.trim()
            ? form.customerNomorHP.trim()
            : undefined,
        hargaJual: parseFloat(parseFromRupiah(form.hargaJual)),
        diskon: form.diskon
          ? parseFloat(parseFromRupiah(form.diskon))
          : undefined,
        profit: parseFloat(parseFromRupiah(form.profit)),
        metodeBayar: form.metodeBayar,
        keterangan: form.keterangan || undefined,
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
      <DialogContent className="flex w-[calc(100%-1.5rem)] max-h-[90dvh] sm:max-h-[90vh] flex-col gap-0 overflow-hidden rounded-xl border p-0 max-w-lg sm:max-w-3xl [&>button:last-child]:hidden">
        <DialogHeader className="flex-row items-center justify-between gap-2 space-y-0 px-4 sm:px-6 py-2 sm:py-3 border-b bg-white text-left flex-shrink-0">
          <DialogTitle className="text-base sm:text-lg">
            {isEditMode ? "Edit Penjualan" : "Tambah Penjualan"}
          </DialogTitle>
          <DialogClose
            aria-label="Tutup"
            className="-mr-2 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 active:bg-slate-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          >
            <X className="h-5 w-5" />
          </DialogClose>
        </DialogHeader>

        <form
          onSubmit={handleSubmitForm}
          className="flex flex-col flex-1 min-h-0 overflow-hidden"
        >
          <div className="px-3 sm:px-6 py-3 overflow-y-auto overscroll-contain flex-1">
            <div className="space-y-3">
              {/* 1. HP yang dijual */}
              <div>
                <span className={labelClass}>HP yang dijual</span>
                {selectedInventory ? (
                  <div className="flex items-center gap-2 rounded-lg border-2 border-emerald-600 bg-emerald-50 p-2">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{
                            backgroundColor: getBrandColor(selectedInventory.brand),
                          }}
                        />
                        <span className="text-sm font-semibold text-slate-900 break-words">
                          {selectedInventory.namaHP}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600">
                        {selectedInventory.brand}
                        {selectedInventory.warna
                          ? ` • ${selectedInventory.warna}`
                          : ""}
                        {" • "}
                        <span className="font-mono">{selectedInventory.imei}</span>
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setForm((prev) => ({ ...prev, inventoryId: null }))
                      }
                      className="min-h-9 shrink-0 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700"
                    >
                      Ganti
                    </button>
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    <div className="flex gap-1.5 overflow-x-auto [scrollbar-width:none]">
                      {["", ...readyBrands].map((brand) => (
                        <button
                          key={brand}
                          type="button"
                          aria-pressed={brandPick === brand}
                          onClick={() => setBrandPick(brand)}
                          className={cn(
                            "flex h-9 shrink-0 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold",
                            brandPick === brand
                              ? "border-slate-900 bg-slate-900 text-white"
                              : "border-slate-300 bg-white text-slate-700",
                          )}
                        >
                          {brand && (
                            <span
                              className="h-2 w-2 rounded-full"
                              style={{ backgroundColor: getBrandColor(brand) }}
                            />
                          )}
                          {brand || "Semua"}
                        </button>
                      ))}
                    </div>
                    <input
                      type="search"
                      aria-label="Cari HP"
                      autoComplete="off"
                      enterKeyHint="search"
                      onKeyDown={(e) => e.key === "Enter" && e.preventDefault()}
                      placeholder="Cari IMEI atau nama HP"
                      value={searchInput}
                      onChange={(e) => setSearchInput(e.target.value)}
                      className={inputClass}
                    />
                    <div className="max-h-44 divide-y divide-slate-100 overflow-y-auto rounded-lg border border-slate-200">
                      {shownInventory.length === 0 && (
                        <p className="p-3 text-center text-xs text-slate-500">
                          Tidak ada HP yang ditemukan.
                        </p>
                      )}
                      {shownInventory.slice(0, 50).map((inv) => (
                        <button
                          key={inv.id}
                          type="button"
                          onClick={() => {
                            setForm((prev) => ({ ...prev, inventoryId: inv.id }));
                            setSearchInput("");
                          }}
                          className="flex w-full items-center gap-2 px-2.5 py-1.5 text-left active:bg-emerald-50"
                        >
                          <span
                            className="h-2.5 w-2.5 shrink-0 rounded-full"
                            style={{ backgroundColor: getBrandColor(inv.brand) }}
                          />
                          <span className="min-w-0 flex-1">
                            <span className="block text-sm font-medium break-words">
                              {inv.namaHP}
                            </span>
                            <span className="block text-xs text-slate-500">
                              {inv.warna || "Tanpa warna"} • {inv.imei}
                            </span>
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* 2. Harga */}
              <div>
                <label htmlFor="penjualan-harga-jual" className={labelClass}>
                  Harga Jual
                </label>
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
                    className={cn(moneyInputClass, "font-semibold")}
                  />
                </div>

                {selectedModal > 0 && (
                  <div className="mt-1.5 grid grid-cols-3 gap-1.5">
                    {MARGINS.map((margin) => {
                      const price = String(Math.round(selectedModal + margin));
                      const active = parseFromRupiah(form.hargaJual) === price;
                      return (
                        <button
                          key={margin}
                          type="button"
                          aria-pressed={active}
                          onClick={() =>
                            setForm((prev) => ({ ...prev, hargaJual: price }))
                          }
                          className={cn(
                            "min-h-9 rounded-lg border text-xs font-semibold",
                            active
                              ? "border-emerald-700 bg-emerald-700 text-white"
                              : "border-emerald-200 bg-emerald-50 text-emerald-900",
                          )}
                        >
                          {formatToRupiah(price)}
                        </button>
                      );
                    })}
                  </div>
                )}

                {diskonOpen || form.diskon ? (
                  <div className="mt-3">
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
                        className={moneyInputClass}
                      />
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setDiskonOpen(true)}
                    className="mt-2 inline-flex min-h-9 items-center gap-1 rounded-lg px-1 text-sm font-medium text-blue-600 hover:text-blue-700"
                  >
                    <Plus className="h-4 w-4" />
                    Tambah diskon
                  </button>
                )}

                {!hideProfit && selectedInventory && form.hargaJual && (
                  <div
                    className={cn(
                      "mt-2 text-sm font-semibold",
                      calculatedProfit > 0 && "text-green-600",
                      calculatedProfit < 0 && "text-red-600",
                      calculatedProfit === 0 && "text-slate-600",
                    )}
                  >
                    Profit: Rp {formatToRupiah(form.profit)}
                  </div>
                )}
              </div>

              {/* 3. Metode Bayar */}
              <div>
                <span className={labelClass}>Bayar pakai</span>
                <div
                  role="radiogroup"
                  aria-label="Metode Bayar"
                  className="grid grid-cols-4 gap-1.5 sm:gap-2"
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
                          "min-h-9 rounded-lg border px-1 text-xs sm:text-sm font-semibold transition",
                          active ? `${choice.on} text-white` : choice.off,
                        )}
                      >
                        {choice.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Tanggal (defaults to today) */}
              <div>
                <label htmlFor="penjualan-tanggal" className={labelClass}>
                  Tanggal
                </label>
                <div className="flex gap-1.5">
                  {["Hari ini", "Kemarin"].map((label, daysAgo) => {
                    const active = form.tanggal === localDate(daysAgo);
                    return (
                      <button
                        key={label}
                        type="button"
                        aria-pressed={active}
                        onClick={() =>
                          setForm((prev) => ({
                            ...prev,
                            tanggal: localDate(daysAgo),
                          }))
                        }
                        className={cn(
                          "shrink-0 rounded-lg border px-2.5 text-xs font-semibold",
                          active
                            ? "border-slate-900 bg-slate-900 text-white"
                            : "border-slate-300 bg-white text-slate-700",
                        )}
                      >
                        {label}
                      </button>
                    );
                  })}
                <input
                  id="penjualan-tanggal"
                  type="date"
                  required
                  value={form.tanggal}
                  onChange={(e) =>
                    setForm({ ...form, tanggal: e.target.value })
                  }
                  className={cn(inputClass, "min-w-0 flex-1")}
                />
                </div>
              </div>

              {/* 4. Customer */}
              <div className="space-y-2">
                <div className="flex items-baseline justify-between gap-2">
                  <span className={sectionTitleClass}>Customer</span>
                  <span className="text-xs text-slate-500">boleh dikosongkan</span>
                </div>
                <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1">
                  <button
                    type="button"
                    aria-pressed={customerMode === "new"}
                    onClick={() => {
                      setCustomerMode("new");
                      setForm((prev) => ({
                        ...prev,
                        customerId: null,
                      }));
                    }}
                    className={cn(
                      "min-h-8 rounded-md text-xs sm:text-sm font-medium transition",
                      customerMode === "new"
                        ? "bg-white text-slate-900 shadow-sm"
                        : "text-slate-600",
                    )}
                  >
                    Customer baru
                  </button>
                  <button
                    type="button"
                    aria-pressed={customerMode === "existing"}
                    onClick={() => {
                      setCustomerMode("existing");
                      setForm((prev) => ({
                        ...prev,
                        customerNama: "",
                        customerNomorHP: "",
                      }));
                    }}
                    className={cn(
                      "min-h-8 rounded-md text-xs sm:text-sm font-medium transition",
                      customerMode === "existing"
                        ? "bg-white text-slate-900 shadow-sm"
                        : "text-slate-600",
                    )}
                  >
                    Sudah pernah beli
                  </button>
                </div>

                {customerMode === "existing" ? (
                  <div>
                    <Popover open={customerOpen} onOpenChange={setCustomerOpen}>
                      <PopoverTrigger asChild>
                        <button
                          type="button"
                          className={cn(
                            triggerClass,
                            !selectedCustomer && "text-slate-400",
                          )}
                        >
                          <span className="truncate">
                            {selectedCustomer
                              ? `${selectedCustomer.nama}${selectedCustomer.nomorHP ? ` - ${selectedCustomer.nomorHP}` : ""}`
                              : "Cari nama atau nomor HP..."}
                          </span>
                          <ChevronsUpDown className="h-4 w-4 shrink-0 opacity-50" />
                        </button>
                      </PopoverTrigger>
                      <PopoverContent
                        side="bottom"
                        className="w-[var(--radix-popover-trigger-width)] p-0"
                        align="start"
                      >
                        <Command shouldFilter={false}>
                          <CommandInput
                            placeholder="Cari nama atau nomor HP..."
                            value={customerSearchInput}
                            onValueChange={setCustomerSearchInput}
                            autoComplete="off"
                          />
                          <CommandList>
                            <CommandEmpty>
                              Tidak ada customer yang ditemukan.
                            </CommandEmpty>
                            <CommandGroup>
                              {customerOptions.map((cust) => (
                                <CommandItem
                                  key={cust.id}
                                  value={String(cust.id)}
                                  onSelect={() => {
                                    setForm((prev) => ({
                                      ...prev,
                                      customerId: cust.id,
                                      customerNama: cust.nama,
                                      customerNomorHP: cust.nomorHP || "",
                                    }));
                                    setCustomerOpen(false);
                                    setCustomerSearchInput("");
                                  }}
                                  className={commandItemClass}
                                >
                                  <div className="flex flex-col text-sm">
                                    <div className="font-medium">
                                      {cust.nama}
                                    </div>
                                    <div className="text-slate-500 text-xs">
                                      {cust.nomorHP}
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
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="penjualan-customer-nama"
                        className={labelClass}
                      >
                        Nama
                      </label>
                      <input
                        id="penjualan-customer-nama"
                        type="text"
                        autoComplete="off"
                        autoCapitalize="words"
                        enterKeyHint="next"
                        onKeyDown={focusNextFieldOnEnter}
                        value={form.customerNama}
                        onChange={(e) =>
                          setForm((prev) => ({
                            ...prev,
                            customerNama: e.target.value,
                          }))
                        }
                        placeholder="Nama customer"
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="penjualan-customer-nomor-hp"
                        className={labelClass}
                      >
                        Nomor HP
                      </label>
                      <input
                        id="penjualan-customer-nomor-hp"
                        type="tel"
                        inputMode="tel"
                        autoComplete="off"
                        enterKeyHint="next"
                        onKeyDown={focusNextFieldOnEnter}
                        value={form.customerNomorHP}
                        onChange={(e) =>
                          setForm((prev) => ({
                            ...prev,
                            customerNomorHP: e.target.value,
                          }))
                        }
                        placeholder="contoh: 081234567890"
                        className={inputClass}
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* 5. Lain-lain */}
              <div>
                <div>
                  <label htmlFor="penjualan-keterangan" className={labelClass}>
                    Keterangan{" "}
                    <span className="font-normal text-slate-500">(opsional)</span>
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
              </div>
            </div>
          </div>

          {/* Footer - stays visible at the bottom */}
          <div className="grid grid-cols-[1fr_2fr] gap-2 px-3 py-2 border-t bg-slate-50 flex-shrink-0 sm:flex sm:justify-end sm:px-6">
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
              className="min-h-10 sm:min-h-0 px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 active:bg-emerald-800 text-sm font-semibold shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading
                ? "Menyimpan..."
                : form.hargaJual
                  ? `Simpan • Rp ${formatToRupiah(form.hargaJual)}`
                  : "Simpan"}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
