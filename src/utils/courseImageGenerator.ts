import COURSE_CATEGORIES from "@/data/categories.json";

const BY_VALUE = new Map(COURSE_CATEGORIES.map((c) => [c.value, c]));

const CATEGORY_HEADER_BG: Record<string, string> = {
  "performing-arts": "bg-community/30",
  "visual-arts": "bg-join/35",
  parenting: "bg-care/35",
  academics: "bg-courses/35",
  language: "bg-content/35",
  spirituality: "bg-content/35",
  lifeskills: "bg-care/35",
  hobbies: "bg-join/35",
  networking: "bg-community/30",
};

export function getCategoryHeaderClass(category?: string | null) {
  return CATEGORY_HEADER_BG[category ?? ""] ?? "bg-courses/35";
}

export function getCategoryIcon(category?: string | null) {
  return BY_VALUE.get(category ?? "")?.icon ?? "📚";
}

export function getCategoryLabel(category: string) {
  return BY_VALUE.get(category)?.label ?? category;
}
