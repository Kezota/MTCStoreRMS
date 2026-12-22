import { brandsList } from "@/lib/constants";
import { getBrandColor } from "@/lib/utils";

// The selected choice takes the popup's own color (--form)
const ON = "border-[var(--form,#2563eb)] bg-[var(--form,#2563eb)] text-white";
const OFF = "border-slate-300 bg-white text-slate-700";

export const tone = (active: boolean) => (active ? ON : OFF);

// Brands with their own button; everything else is under "Lainnya"
export const MAIN_BRANDS = ["SAMSUNG", "OPPO", "VIVO", "REALME"];
export const OTHER = "LAINNYA";
export const OTHER_BRANDS: string[] = brandsList.filter(
  (brand) => !MAIN_BRANDS.includes(brand),
);
export const isOtherBrand = (brand: string) =>
  !MAIN_BRANDS.includes(brand.toUpperCase());
export const brandLabel = (brand: string) =>
  brand === OTHER ? "Lainnya" : brand.charAt(0) + brand.slice(1).toLowerCase();

// A selected brand button takes the brand's own color
export const brandStyle = (active: boolean, brand: string) => {
  const color = getBrandColor(brand);
  if (!active || color === "#e5e7eb") return undefined;
  return {
    backgroundColor: color,
    borderColor: color,
    // Yellow is too light for white text
    color: brand.toUpperCase() === "REALME" ? "#1f2937" : "#fff",
  };
};
