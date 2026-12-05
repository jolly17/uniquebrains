import {
  BookOpenText,
  FlowerLotus,
  GameController,
  Globe,
  Handshake,
  MaskHappy,
  PaintBrush,
  Plant,
  UsersThree,
  type Icon,
} from "@phosphor-icons/react";

// flat pastel tile per category, [light, dark]
const TINTS: Record<string, [string, string]> = {
  "performing-arts": ["#fbe4ee", "#33202a"],
  "visual-arts": ["#fdf0e4", "#2e241c"],
  parenting: ["#ece8f8", "#262236"],
  academics: ["#e6f0f9", "#1c2a38"],
  language: ["#fbe7e2", "#30201d"],
  spirituality: ["#e3f4ec", "#16291f"],
  lifeskills: ["#eef5dc", "#222a16"],
  hobbies: ["#fbf1d9", "#2b2414"],
  networking: ["#e2f3f5", "#16282b"],
};

const PICTOGRAMS: Record<string, Icon> = {
  "performing-arts": MaskHappy,
  "visual-arts": PaintBrush,
  parenting: UsersThree,
  academics: BookOpenText,
  language: Globe,
  spirituality: FlowerLotus,
  lifeskills: Plant,
  hobbies: GameController,
  networking: Handshake,
};

export function generateCourseImage(category?: string | null) {
  const [light, dark] = TINTS[category ?? ""] ?? ["#e6f0f9", "#1c2a38"];
  return {
    gradient: [light, dark],
    style: {
      background: `light-dark(${light}, ${dark})`,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
    },
  };
}

export function getCategoryPictogram(category?: string | null): Icon {
  return PICTOGRAMS[category ?? ""] ?? BookOpenText;
}

const NAMES: Record<string, string> = {
  "performing-arts": "Performing Arts",
  "visual-arts": "Visual Arts",
  parenting: "Parenting",
  academics: "Academics",
  language: "Language",
  spirituality: "Spirituality",
  lifeskills: "Life Skills",
  hobbies: "Hobbies & Fun",
  networking: "Networking",
};

export function getCategoryName(category?: string | null) {
  if (!category) return "";
  return NAMES[category] ?? category.charAt(0).toUpperCase() + category.slice(1).replace(/-/g, " ");
}
