import { getProduct, type Product } from "@/data/products";

const RELATED: Record<string, string[]> = {
  "smart-cedi-2026": ["budget-planner", "workbook", "weekly-planner"],
  "semester-tracker-cgpa": ["weekly-planner", "daily-planner", "smart-cedi-2026"],
  "semester-tracker-cwa": ["weekly-planner", "daily-planner", "smart-cedi-2026"],
  "weekly-planner": ["daily-planner", "budget-planner", "semester-tracker-cgpa"],
  "daily-planner": ["weekly-planner", "budget-planner", "smart-cedi-2026"],
  "budget-planner": ["smart-cedi-2026", "workbook", "weekly-planner"],
  workbook: ["smart-cedi-2026", "budget-planner", "sales-tracker"],
  "sales-tracker": ["budget-planner", "workbook", "smart-cedi-2026"],
};

export function relatedProducts(slug: string): Product[] {
  return (RELATED[slug] ?? [])
    .map((item) => getProduct(item))
    .filter((item): item is Product => Boolean(item));
}
