export const DIET_TAGS = ["vegetarian", "vegan", "halal", "spicy", "gluten", "nuts", "dairy", "egg", "seafood", "sesame", "soy"] as const;
export type DietTag = (typeof DIET_TAGS)[number];
/** Allergens are "contains"; the rest are diet badges. */
export const ALLERGENS: DietTag[] = ["gluten", "nuts", "dairy", "egg", "seafood", "sesame", "soy"];
export const TAG_LABEL: Record<DietTag, { en: string; ar: string }> = {
  vegetarian: { en: "Vegetarian", ar: "نباتي" }, vegan: { en: "Vegan", ar: "نباتي صرف" }, halal: { en: "Halal", ar: "حلال" }, spicy: { en: "Spicy", ar: "حار" },
  gluten: { en: "Gluten", ar: "غلوتين" }, nuts: { en: "Nuts", ar: "مكسرات" }, dairy: { en: "Dairy", ar: "ألبان" }, egg: { en: "Egg", ar: "بيض" },
  seafood: { en: "Seafood", ar: "مأكولات بحرية" }, sesame: { en: "Sesame", ar: "سمسم" }, soy: { en: "Soy", ar: "صويا" },
};
export const EXPENSE_CATEGORIES = ["Food purchases", "Beverage purchases", "Packaging", "Salaries", "Rent", "Utilities", "Marketing", "Delivery commission", "Maintenance", "Cleaning & supplies", "Licences & fees", "Other"] as const;
/** Purchases that count as cost of goods sold in the P&L. */
export const COGS_CATEGORIES = ["Food purchases", "Beverage purchases", "Packaging"];
export const UNITS = ["g", "kg", "ml", "l", "pcs"] as const;
export const ROLE_LABEL = { manager: "Manager", cashier: "Cashier", waiter: "Waiter", kitchen: "Kitchen" } as const;
export const DEFAULT_ACCOUNTS = {
  sales: "200", service: "210", tax: "825", tips: "820", discounts: "205", cash: "090", bank: "091", card: "092", online: "093", receivable: "610",
  expenses: {
    "Food purchases": "310", "Beverage purchases": "311", Packaging: "312", Salaries: "477", Rent: "469", Utilities: "445", Marketing: "400",
    "Delivery commission": "404", Maintenance: "473", "Cleaning & supplies": "461", "Licences & fees": "425", Other: "429",
  } as Record<string, string>,
};
