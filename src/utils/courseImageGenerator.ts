import COURSE_CATEGORIES from "@/data/categories.json";

const BY_VALUE = new Map(COURSE_CATEGORIES.map((c) => [c.value, c]));

export function generateCourseImage(category?: string | null) {
  const gradient = BY_VALUE.get(category ?? "")?.gradient ?? ["#667eea", "#764ba2"];
  return {
    gradient,
    style: {
      background: `linear-gradient(135deg, ${gradient[0]} 0%, ${gradient[1]} 100%)`,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      color: "white",
    },
  };
}

export function getCategoryIcon(category?: string | null) {
  return BY_VALUE.get(category ?? "")?.icon ?? "📚";
}

export function getCategoryLabel(category: string) {
  return BY_VALUE.get(category)?.label ?? category;
}
