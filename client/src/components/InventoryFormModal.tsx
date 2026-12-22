import {
  useState,
  useEffect,
  useMemo,
  useCallback,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import { Plus, Trash2, X } from "lucide-react";
import {
  MAIN_BRANDS,
  OTHER,
  OTHER_BRANDS,
  tone,
  brandStyle,
  brandLabel,
  isOtherBrand,
} from "@/lib/tones";
import {
  useCreateInventoryMutation,
  useCreateBulkInventoryMutation,
  useUpdateInventoryMutation,
} from "@/hooks/mutations/useInventoryMutations";
import {
  useGetInventoryModalsByNamaHP,
} from "@/hooks/queries/useInventoryQueries";
import type { InventoryItem } from "@/lib/types";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ColorInput } from "@/components/ColorInput";
import { DateStepper } from "@/components/DateStepper";
import { cn, normalizeDateInput, localDate } from "@/lib/utils";

interface InventoryFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  isEditMode: boolean;
  item?: InventoryItem | null;
}

interface PhoneVariant {
  id: number;
  imei: string;
  warna: string;
}

const FORM_STORAGE_KEY = "inventory_form_draft";

const labelClass = "block text-xs sm:text-sm font-medium text-slate-700 mb-1";
const fieldBase =
  "w-full min-h-9 md:min-h-0 py-1.5 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500";
const inputClass = `${fieldBase} px-3`;
const moneyInputClass = `${fieldBase} pl-10 pr-3`;
const formatTanggal = (iso: string) =>
  new Date(iso).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });

const COLOR_CHOICES = ["Hitam", "Putih", "Biru", "Hijau", "Ungu", "Silver", "Gold", "Pink"];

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

interface FormData {
  tanggalMasuk: string;
  brand: string;
  namaHP: string;
  modalAwal: string;
  cashback: string;
  modalFinal: string;
  status: "READY" | "TERJUAL" | "DIKEMBALIKAN";
}

const saveFormToStorage = (formData: FormData, variants: PhoneVariant[]) => {
  try {
    localStorage.setItem(
      FORM_STORAGE_KEY,
      JSON.stringify({ form: formData, variants, savedOn: localDate() }),
    );
  } catch (error) {
    console.error("Failed to save form to localStorage:", error);
  }
};

const loadFormFromStorage = () => {
  try {
    const saved = localStorage.getItem(FORM_STORAGE_KEY);
    return saved ? JSON.parse(saved) : null;
  } catch (error) {
    console.error("Failed to load form from localStorage:", error);
    return null;
  }
};

const clearFormStorage = () => {
  try {
    localStorage.removeItem(FORM_STORAGE_KEY);
  } catch (error) {
    console.error("Failed to clear form from localStorage:", error);
  }
};

export const InventoryFormModal = ({
  isOpen,
  onClose,
  isEditMode,
  item,
}: InventoryFormModalProps) => {
  const [form, setForm] = useState({
    tanggalMasuk: "",
    brand: "",
    namaHP: "",
    modalAwal: "",
    cashback: "",
    modalFinal: "",
    status: "READY" as "READY" | "TERJUAL" | "DIKEMBALIKAN",
  });

  const [phoneVariants, setPhoneVariants] = useState<PhoneVariant[]>([
    { id: 1, imei: "", warna: "" },
  ]);

  const [otherBrand, setOtherBrand] = useState(false);
  const [cashbackShown, setCashbackShown] = useState(false);
  const [lastEditedField, setLastEditedField] = useState<
    "cashback" | "modalFinal" | null
  >(null);

  const createMutation = useCreateInventoryMutation();
  const createBulkMutation = useCreateBulkInventoryMutation();
  const updateMutation = useUpdateInventoryMutation();

  // Only fetch modal options when there's a namaHP value AND modal is open
  const shouldFetchModals = isOpen && form.namaHP.trim().length > 2;
  const { data: modalData } = useGetInventoryModalsByNamaHP(
    shouldFetchModals ? form.namaHP : undefined,
  );
  // An older server sends prices without dates
  const priceHistory: { modal: string; tanggal?: string }[] = useMemo(
    () =>
      modalData?.data.history ??
      (modalData?.data.modals ?? []).map((modal) => ({ modal: String(modal) })),
    [modalData],
  );

  // Initialize form when opening create mode - restore from localStorage if available
  useEffect(() => {
    if (isOpen && !isEditMode) {
      setOtherBrand(false);
      setCashbackShown(false);
      setLastEditedField(null);
      const saved = loadFormFromStorage();
      if (saved && saved.form && saved.variants) {
        // A draft from another day must not carry its old date along
        setForm(
          saved.savedOn === localDate()
            ? saved.form
            : { ...saved.form, tanggalMasuk: localDate() },
        );
        setPhoneVariants(saved.variants);
      } else {
        setForm({
          tanggalMasuk: localDate(),
          brand: "",
          namaHP: "",
          modalAwal: "",
          cashback: "",
          modalFinal: "",
          status: "READY" as "READY" | "TERJUAL" | "DIKEMBALIKAN",
        });
        setPhoneVariants([{ id: 1, imei: "", warna: "" }]);
      }
    }
  }, [isOpen, isEditMode]);

  // Initialize form when editing
  useEffect(() => {
    if (isOpen && isEditMode && item) {
      setCashbackShown(false);
      setLastEditedField(null);
      // Clear any draft when editing
      clearFormStorage();
      setForm({
        tanggalMasuk: new Date(item.tanggalMasuk).toISOString().slice(0, 10),
        brand: item.brand,
        namaHP: item.namaHP,
        modalAwal: String(item.modalAwal ?? ""),
        cashback: item.cashback ? String(item.cashback) : "",
        modalFinal: String(item.modalFinal ?? ""),
        status: item.status,
      });
      setPhoneVariants([{ id: 1, imei: item.imei, warna: item.warna || "" }]);
    }
  }, [isOpen, isEditMode, item]);

  // Format number to Rupiah display (without Rp prefix)
  const formatToRupiah = useCallback((value: string): string => {
    const numbers = value.replace(/\D/g, "");
    return numbers.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  }, []);

  // Parse Rupiah display back to number
  const parseFromRupiah = useCallback((value: string): string => {
    return value.replace(/\./g, "");
  }, []);

  // Save form to localStorage on every change (only in create mode)
  useEffect(() => {
    if (isOpen && !isEditMode) {
      saveFormToStorage(form, phoneVariants);
    }
  }, [form, phoneVariants, isOpen, isEditMode]);

  // Auto-calculate modalFinal when cashback changes OR cashback when modalFinal changes
  useEffect(() => {
    if (!form.modalAwal) return;

    const modalAwalNum = parseFloat(parseFromRupiah(form.modalAwal));
    if (isNaN(modalAwalNum) || modalAwalNum === 0) return;

    // User edited cashback -> calculate modalFinal
    if (lastEditedField === "cashback") {
      const cashbackStr = form.cashback.trim();

      if (!cashbackStr || cashbackStr === "0") {
        // Cashback cleared or set to 0 -> modalFinal = modalAwal
        setForm((prev) => ({
          ...prev,
          modalFinal: String(modalAwalNum),
        }));
      } else {
        const cashbackNum = parseFloat(parseFromRupiah(cashbackStr));
        if (!isNaN(cashbackNum)) {
          const calculatedModalFinal = modalAwalNum - cashbackNum;
          setForm((prev) => ({
            ...prev,
            modalFinal: String(calculatedModalFinal), // Allow negative if cashback > modalAwal
          }));
        }
      }
    }
    // User edited modalFinal -> calculate cashback
    else if (lastEditedField === "modalFinal") {
      const modalFinalStr = form.modalFinal.trim();

      if (!modalFinalStr || modalFinalStr === "0") {
        // ModalFinal cleared -> no cashback; on save it falls back to modalAwal.
        // (Setting cashback = modalAwal here used to save Modal Final as Rp 0.)
        setForm((prev) => ({
          ...prev,
          cashback: "",
        }));
      } else {
        const modalFinalNum = parseFloat(parseFromRupiah(modalFinalStr));
        if (!isNaN(modalFinalNum)) {
          const calculatedCashback = modalAwalNum - modalFinalNum;
          setForm((prev) => ({
            ...prev,
            cashback: String(calculatedCashback), // Can be negative if modalFinal > modalAwal
          }));
        }
      }
    }
  }, [
    form.modalAwal,
    form.cashback,
    form.modalFinal,
    lastEditedField,
    parseFromRupiah,
  ]);

  const handleAddVariant = useCallback(() => {
    const newId = Math.max(...phoneVariants.map((v) => v.id), 0) + 1;
    setPhoneVariants([...phoneVariants, { id: newId, imei: "", warna: "" }]);
  }, [phoneVariants]);

  const handleRemoveVariant = useCallback((id: number) => {
    setPhoneVariants((prev) => prev.filter((v) => v.id !== id));
  }, []);

  const handleVariantChange = useCallback(
    (id: number, field: "imei" | "warna", value: string) => {
      setPhoneVariants((prev) =>
        prev.map((v) => (v.id === id ? { ...v, [field]: value } : v)),
      );
    },
    [],
  );

  const handleSubmitForm = useCallback(
    async (event: FormEvent) => {
      event.preventDefault();

      const modalAwalValue = parseFloat(parseFromRupiah(form.modalAwal));
      const cashbackValue = form.cashback
        ? parseFloat(parseFromRupiah(form.cashback))
        : null;
      const modalFinalValue = form.modalFinal
        ? parseFloat(parseFromRupiah(form.modalFinal))
        : modalAwalValue - (cashbackValue || 0); // Default to modalAwal if not provided

      // A phone can't cost Rp 0; this usually means cashback equals modal awal
      if (!(modalFinalValue > 0)) {
        alert(
          "Modal Final tidak boleh Rp 0 atau minus. Cek lagi Modal Awal dan Cashback.",
        );
        return;
      }

      const normalizedTanggalMasuk =
        normalizeDateInput(form.tanggalMasuk) || form.tanggalMasuk;

      const baseData = {
        tanggalMasuk: normalizedTanggalMasuk,
        brand: form.brand,
        namaHP: form.namaHP,
        modalAwal: modalAwalValue,
        cashback: cashbackValue,
        modalFinal: modalFinalValue,
      };

      if (isEditMode && item) {
        await updateMutation.mutateAsync({
          id: item.id,
          payload: {
            ...baseData,
            imei: phoneVariants[0].imei,
            warna: phoneVariants[0].warna || undefined,
            status: form.status,
          },
        });
      } else {
        // Create multiple items using bulk API
        const items = phoneVariants.map((variant) => ({
          ...baseData,
          imei: variant.imei,
          warna: variant.warna || undefined,
        }));

        await createBulkMutation.mutateAsync({ items });
      }

      // Reset form after successful submit
      clearFormStorage();
      setForm({
        tanggalMasuk: "",
        brand: "",
        namaHP: "",
        modalAwal: "",
        cashback: "",
        modalFinal: "",
        status: "READY",
      });
      setPhoneVariants([{ id: 1, imei: "", warna: "" }]);

      onClose();
    },
    [
      form,
      phoneVariants,
      isEditMode,
      item,
      updateMutation,
      createBulkMutation,
      parseFromRupiah,
      onClose,
    ],
  );

  const typedBrand = otherBrand || (!!form.brand && isOtherBrand(form.brand));
  // Colours used before first, then the common ones
  const colorOptions = useMemo(() => {
    const seen = new Map<string, string>();
    for (const color of [...(modalData?.data.warnas ?? []), ...COLOR_CHOICES]) {
      const key = color.trim().toLowerCase();
      if (key && !seen.has(key)) seen.set(key, color.trim());
    }
    return [...seen.values()];
  }, [modalData]);

  // Never hide a value that will be saved
  const showCashback =
    cashbackShown ||
    !!form.cashback ||
    (!!form.modalFinal &&
      Number(form.modalFinal) !== Number(form.modalAwal));
  // Without cashback, Modal Final just follows Modal Awal
  const changeModalAwal = (modalAwal: string) => {
    // Keep the cashback and let Modal Final move with the new Modal Awal
    if (form.cashback && !lastEditedField) setLastEditedField("cashback");
    setForm((prev) => ({
      ...prev,
      modalAwal,
      modalFinal: showCashback ? prev.modalFinal : "",
    }));
  };

  const isLoading =
    createMutation.isPending ||
    createBulkMutation.isPending ||
    updateMutation.isPending;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent
        // Focus the popup itself, so the close button isn't ringed on open
        onOpenAutoFocus={(e) => {
          e.preventDefault();
          (e.currentTarget as HTMLElement).focus();
        }}
        className="flex w-[calc(100%-1.5rem)] max-h-[90dvh] sm:max-h-[90vh] flex-col gap-0 overflow-hidden rounded-xl border p-0 max-w-lg sm:max-w-4xl [&>button:last-child]:hidden">
        <DialogHeader className="flex-row items-center justify-between gap-2 space-y-0 px-4 sm:px-6 py-2 sm:py-3 bg-blue-700 text-white text-left flex-shrink-0">
          <DialogTitle className="text-base sm:text-lg">
            {isEditMode ? "Edit Inventory" : "Tambah Inventory"}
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
          <div className="px-3 sm:px-6 py-3 overflow-y-auto overscroll-contain flex-1">
            <div className="space-y-3">
              {/* Common Fields */}
              <div className="grid grid-cols-2 gap-x-2 gap-y-2.5 sm:gap-4">
                {/* Tanggal Masuk */}
                <div className="col-span-2 sm:col-span-1">
                  <label htmlFor="inventory-tanggal-masuk" className={labelClass}>
                    Tanggal Masuk
                  </label>
                  <DateStepper
                    id="inventory-tanggal-masuk"
                    value={form.tanggalMasuk}
                    onChange={(tanggalMasuk) =>
                      setForm((prev) => ({ ...prev, tanggalMasuk }))
                    }
                  />
                </div>

                {/* Brand */}
                <div className="col-span-2 sm:col-span-1">
                  <span className={labelClass}>Brand</span>
                  <div className="grid grid-cols-5 gap-1">
                    {[...MAIN_BRANDS, OTHER].map((brand) => {
                      const active =
                        brand === OTHER
                          ? typedBrand
                          : !otherBrand && form.brand.toUpperCase() === brand;
                      return (
                        <button
                          key={brand}
                          type="button"
                          aria-pressed={active}
                          style={brandStyle(active, brand === OTHER ? form.brand : brand)}
                          onClick={() => {
                            setOtherBrand(brand === OTHER);
                            setForm({
                              ...form,
                              brand: brand === OTHER ? "" : brand,
                            });
                          }}
                          className={cn(
                            "h-9 min-w-0 rounded-lg border px-0.5 text-[11px] sm:text-xs font-semibold",
                            tone(active),
                          )}
                        >
                          {brandLabel(brand)}
                        </button>
                      );
                    })}
                  </div>
                  {typedBrand && (
                    <>
                      <div className="mt-1.5 flex gap-1 overflow-x-auto [scrollbar-width:none]">
                        {OTHER_BRANDS.map((brand) => (
                          <button
                            key={brand}
                            type="button"
                            onClick={() => {
                              setOtherBrand(true);
                              setForm({ ...form, brand });
                            }}
                            style={brandStyle(form.brand === brand, brand)}
                            className={cn(
                              "h-8 shrink-0 rounded-lg border px-2.5 text-xs font-semibold",
                              tone(form.brand === brand),
                            )}
                          >
                            {brandLabel(brand)}
                          </button>
                        ))}
                      </div>
                      <input
                        aria-label="Nama brand lain"
                        autoComplete="off"
                        required
                        placeholder="Atau ketik brand baru"
                        value={form.brand}
                        onChange={(e) => {
                          setOtherBrand(true);
                          setForm({ ...form, brand: e.target.value });
                        }}
                        className={cn(inputClass, "mt-1.5")}
                      />
                    </>
                  )}
                </div>

                {/* Nama HP */}
                <div className="col-span-2 sm:col-span-1">
                  <label htmlFor="inventory-nama-hp" className={labelClass}>
                    Nama HP
                  </label>
                  <input
                    id="inventory-nama-hp"
                    autoComplete="off"
                    enterKeyHint="next"
                    onKeyDown={focusNextFieldOnEnter}
                    required
                    placeholder="contoh: A15 8/256"
                    value={form.namaHP}
                    onChange={(e) =>
                      setForm({ ...form, namaHP: e.target.value })
                    }
                    className={inputClass}
                  />
                </div>

                {/* Modal Awal */}
                <div className="col-span-2 sm:col-span-1">
                  <div className="flex items-end justify-between gap-2">
                    <label htmlFor="inventory-modal-awal" className={labelClass}>
                      Modal Awal
                    </label>
                    {!showCashback && (
                      <button
                        type="button"
                        onClick={() => setCashbackShown(true)}
                        className="mb-1 text-xs font-semibold text-blue-600"
                      >
                        + Cashback
                      </button>
                    )}
                  </div>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 text-sm pointer-events-none">
                      Rp
                    </span>
                    <input
                      id="inventory-modal-awal"
                      type="text"
                      inputMode="numeric"
                      autoComplete="off"
                      enterKeyHint="next"
                      onKeyDown={focusNextFieldOnEnter}
                      required
                      value={formatToRupiah(form.modalAwal)}
                      onChange={(e) =>
                        changeModalAwal(parseFromRupiah(e.target.value))
                      }
                      placeholder="contoh: 2.500.000"
                      className={moneyInputClass}
                    />
                  </div>
                  {priceHistory.length > 0 && (
                    <select
                      aria-label="Pilih dari history"
                      value=""
                      onChange={(e) =>
                        changeModalAwal(e.target.value)
                      }
                      className={cn(inputClass, "mt-1.5 text-slate-600")}
                    >
                      <option value="" disabled>
                        Pilih dari history
                      </option>
                      {priceHistory.map(({ modal, tanggal }) => (
                        <option key={modal} value={String(Number(modal))}>
                          Rp {Number(modal).toLocaleString("id-ID")}
                          {tanggal && ` • ${formatTanggal(tanggal)}`}
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                {showCashback && (
                  <>
                {/* Cashback */}
                <div className="sm:col-span-1">
                  <label htmlFor="inventory-cashback" className={labelClass}>
                    Cashback
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 text-sm pointer-events-none">
                      Rp
                    </span>
                    <input
                      id="inventory-cashback"
                      type="text"
                      inputMode="numeric"
                      autoComplete="off"
                      enterKeyHint="next"
                      onKeyDown={focusNextFieldOnEnter}
                      value={formatToRupiah(form.cashback)}
                      onChange={(e) => {
                        setLastEditedField("cashback");
                        setForm({
                          ...form,
                          cashback: parseFromRupiah(e.target.value),
                        });
                      }}
                      placeholder="0"
                      className={moneyInputClass}
                    />
                  </div>
                </div>

                {/* Modal Final */}
                <div className="sm:col-span-1">
                  <label htmlFor="inventory-modal-final" className={labelClass}>
                    Modal Final
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 text-sm pointer-events-none">
                      Rp
                    </span>
                    <input
                      id="inventory-modal-final"
                      type="text"
                      inputMode="numeric"
                      autoComplete="off"
                      enterKeyHint="next"
                      onKeyDown={focusNextFieldOnEnter}
                      value={formatToRupiah(form.modalFinal)}
                      onChange={(e) => {
                        setLastEditedField("modalFinal");
                        setForm({
                          ...form,
                          modalFinal: parseFromRupiah(e.target.value),
                        });
                      }}
                      placeholder="0"
                      className={moneyInputClass}
                    />
                  </div>
                </div>
                  </>
                )}

                {/* Status - only on edit */}
                {isEditMode && (
                  <div className="col-span-2 sm:col-span-1">
                    <label htmlFor="inventory-status" className={labelClass}>
                      Status
                    </label>
                    <select
                      id="inventory-status"
                      value={form.status}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          status: e.target.value as
                            | "READY"
                            | "TERJUAL"
                            | "DIKEMBALIKAN",
                        })
                      }
                      className={inputClass}
                    >
                      <option value="READY">Ready</option>
                      <option value="TERJUAL">Terjual</option>
                      <option value="DIKEMBALIKAN">Dikembalikan</option>
                    </select>
                  </div>
                )}
              </div>

              {/* Phone Variants Section */}
              <div className="border-t pt-3">
                <div className="flex flex-row items-center justify-between gap-2 sm:gap-3 mb-2">
                  <span className="block text-sm font-semibold text-slate-900">
                    {isEditMode ? "IMEI & Warna" : "Daftar HP (IMEI & Warna)"}
                  </span>
                  {!isEditMode && (
                    <button
                      type="button"
                      onClick={handleAddVariant}
                      className="flex min-h-9 md:min-h-0 items-center gap-1 px-3 py-1.5 md:py-1.5 bg-blue-600 text-white text-sm md:text-xs font-medium rounded-lg md:rounded hover:bg-blue-700 active:bg-blue-800 whitespace-nowrap"
                    >
                      <Plus className="w-4 h-4 md:w-3.5 md:h-3.5" />
                      Tambah HP
                    </button>
                  )}
                </div>

                <div className="space-y-2 border rounded-lg p-1.5 sm:p-3 bg-slate-50/50 sm:max-h-[40vh] sm:overflow-y-auto sm:pr-2">
                  {phoneVariants.map((variant, index) => (
                    <div
                      key={variant.id}
                      className="flex flex-row items-start gap-2 sm:gap-3 p-2 bg-white rounded-lg border border-slate-200"
                    >
                      <div className="flex-1 min-w-0 grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {/* IMEI */}
                        <div>
                          <label
                            htmlFor={`inventory-imei-${variant.id}`}
                            className={labelClass}
                          >
                            IMEI {!isEditMode && `#${index + 1}`}
                          </label>
                          <input
                            id={`inventory-imei-${variant.id}`}
                            type="text"
                            inputMode="numeric"
                            autoComplete="off"
                            enterKeyHint="next"
                            onKeyDown={focusNextFieldOnEnter}
                            required
                            placeholder="15 digit IMEI"
                            value={variant.imei}
                            onChange={(e) =>
                              handleVariantChange(
                                variant.id,
                                "imei",
                                e.target.value,
                              )
                            }
                            className={inputClass}
                          />
                        </div>

                        {/* Warna */}
                        <div>
                          <label
                            htmlFor={`inventory-warna-${variant.id}`}
                            className={labelClass}
                          >
                            Warna
                          </label>
                          <ColorInput
                            id={`inventory-warna-${variant.id}`}
                            value={variant.warna}
                            options={colorOptions}
                            onChange={(warna) =>
                              handleVariantChange(variant.id, "warna", warna)
                            }
                            enterKeyHint={
                              index < phoneVariants.length - 1
                                ? "next"
                                : "done"
                            }
                            onKeyDown={
                              index < phoneVariants.length - 1
                                ? focusNextFieldOnEnter
                                : undefined
                            }
                            className={inputClass}
                          />
                        </div>
                      </div>

                      {/* Remove button */}
                      {!isEditMode && phoneVariants.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveVariant(variant.id)}
                          className="flex-shrink-0 mt-[26px] md:mt-6 flex h-11 w-11 md:h-9 md:w-9 items-center justify-center text-red-600 hover:bg-red-50 active:bg-red-100 rounded-lg transition-colors"
                          title="Hapus HP ini"
                          aria-label={`Hapus HP #${index + 1}`}
                        >
                          <Trash2 className="w-5 h-5 md:w-4 md:h-4" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Footer - stays visible at the bottom */}
          <div className="grid grid-cols-[1fr_2fr] gap-2 px-3 py-2 border-t bg-white flex-shrink-0 sm:flex sm:justify-end sm:px-6">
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
              className="min-h-10 sm:min-h-0 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 active:bg-blue-800 text-sm font-semibold shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? "Menyimpan..." : !isEditMode && phoneVariants.length > 1
                  ? `Simpan ${phoneVariants.length} HP`
                  : "Simpan"}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default InventoryFormModal;
