export const INTERESTS = [
  "Money Management",
  "Semester Planning",
  "Sales Tracking",
  "Student Resources",
  "Smart Cedi Products",
] as const;

export const CONTACT_CATEGORIES = [
  "Product question",
  "Order/payment question",
  "Student Hub support",
  "Technical problem",
  "General inquiry",
] as const;

export type Interest = (typeof INTERESTS)[number];
export type ContactCategory = (typeof CONTACT_CATEGORIES)[number];
