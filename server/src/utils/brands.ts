// Brands with their own filter; "OTHERS" means every brand not in this list
export const MAIN_BRANDS = [
  "OPPO",
  "VIVO",
  "XIAOMI",
  "SAMSUNG",
  "APPLE",
  "REALME",
  "INFINIX",
  "ITEL",
  "NOKIA",
  "ADVAN",
  "TECNO",
];

/** Database filter for a comma-separated brand list */
export const brandWhere = (brand: string) => {
  const brands = brand.split(",").map((b) => b.trim());
  const named = { brand: { in: brands.filter((b) => b !== "OTHERS") } };
  return brands.includes("OTHERS")
    ? { OR: [named, { brand: { notIn: MAIN_BRANDS } }] }
    : named;
};
