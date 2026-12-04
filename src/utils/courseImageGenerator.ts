const GRADIENTS: Record<string, [string, string]> = {
  "performing-arts": ["#f093fb", "#f5576c"],
  "visual-arts": ["#fa709a", "#fee140"],
  parenting: ["#667eea", "#764ba2"],
  academics: ["#4facfe", "#00f2fe"],
  language: ["#ff6b6b", "#feca57"],
  spirituality: ["#43e97b", "#38f9d7"],
  lifeskills: ["#feca57", "#ff6b6b"],
  hobbies: ["#a18cd1", "#fbc2eb"],
  networking: ["#89f7fe", "#66a6ff"],
};

const ICONS: Record<string, string> = {
  "performing-arts": "🎭",
  "visual-arts": "🎨",
  parenting: "👨‍👩‍👧‍👦",
  academics: "📚",
  language: "🌍",
  spirituality: "🧘",
  lifeskills: "🌱",
  hobbies: "🎮",
  networking: "☕",
};

export function generateCourseImage(category?: string | null) {
  const gradient = GRADIENTS[category ?? ""] ?? ["#667eea", "#764ba2"];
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
  return ICONS[category ?? ""] ?? "📚";
}
