import type { IconifyIcon } from "@iconify/react";
import brain from "@iconify-icons/fluent-emoji-flat/brain";
import bubbles from "@iconify-icons/fluent-emoji-flat/bubbles";
import rainbow from "@iconify-icons/fluent-emoji-flat/rainbow";

export type Article = { path: string; title: string; description: string; emoji: IconifyIcon };

export const ARTICLES: Article[] = [
  {
    path: "/content/neurodiversity",
    title: "Understanding neurodiversity",
    description:
      "Explore how neurotypical and neurodivergent individuals experience different aspects of cognition and daily life.",
    emoji: brain,
  },
  {
    path: "/content/sensory-differences",
    title: "Sensory differences",
    description:
      "Learn about hyposensitivity and hypersensitivity across all eight senses in neurodivergent individuals.",
    emoji: rainbow,
  },
  {
    path: "/content/hygiene-guide",
    title: "Hygiene and body care guide",
    description:
      "A practical guide for supporting autistic individuals through hygiene milestones with sensory and cognitive strategies.",
    emoji: bubbles,
  },
];
