export const BENEFIT_CATEGORIES = [
  { value: "travel", label: "Travel", icon: "🚆" },
  { value: "cinema", label: "Cinema", icon: "🎬" },
  { value: "theatre", label: "Theatre", icon: "🎭" },
  { value: "attractions", label: "Attractions", icon: "🎡" },
  { value: "zoos", label: "Zoos", icon: "🦒" },
  { value: "gardens", label: "Gardens", icon: "🌳" },
  { value: "museums", label: "Museums", icon: "🏛️" },
  { value: "heritage", label: "Heritage", icon: "🏰" },
];

export const BENEFIT_COUNTRIES = [
  { code: "GB", name: "United Kingdom", flag: "🇬🇧" },
  { code: "IN", name: "India", flag: "🇮🇳" },
];

export const categoryLabel = (value: string | null) =>
  BENEFIT_CATEGORIES.find((c) => c.value === value)?.label ?? value ?? "Other";

export const formatChecked = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : null;

// same idea as the course card images: gradient plus a big emoji per category
const IMAGE_GRADIENTS: Record<string, [string, string]> = {
  travel: ["#4facfe", "#00f2fe"],
  cinema: ["#f5576c", "#764ba2"],
  theatre: ["#f093fb", "#f5576c"],
  attractions: ["#fa709a", "#fee140"],
  zoos: ["#43e97b", "#38f9d7"],
  gardens: ["#56ab2f", "#a8e063"],
  museums: ["#667eea", "#764ba2"],
  heritage: ["#d4a373", "#8d5524"],
};

export function benefitImage(category: string | null) {
  const [from, to] = IMAGE_GRADIENTS[category ?? ""] ?? ["#667eea", "#764ba2"];
  return {
    style: { background: `linear-gradient(135deg, ${from} 0%, ${to} 100%)` },
    icon: BENEFIT_CATEGORIES.find((c) => c.value === category)?.icon ?? "🎁",
  };
}
