import { createContext, useContext, useEffect, useState } from "react";

export type Sensory = "vivid" | "calm" | "focus";

export const SENSORY_MODES: { value: Sensory; label: string; description: string }[] = [
  { value: "vivid", label: "Vivid", description: "Full colour and gently moving pictures." },
  {
    value: "calm",
    label: "Calm",
    description: "Softer colours, nothing moves, fewer pictures, quieter banners.",
  },
  {
    value: "focus",
    label: "Focus",
    description:
      "Plain page with no decoration, more space between lines and words, underlined links.",
  },
];

type SensoryProviderState = {
  sensory: Sensory;
  setSensory: (sensory: Sensory) => void;
};

const SensoryProviderContext = createContext<SensoryProviderState | undefined>(undefined);

// people who asked their device to reduce motion start in calm
const startingMode = (): Sensory =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "calm" : "vivid";

export function SensoryProvider({
  children,
  storageKey = "uniquebrains-sensory",
}: {
  children: React.ReactNode;
  storageKey?: string;
}) {
  const [sensory, setSensory] = useState<Sensory>(
    () => (localStorage.getItem(storageKey) as Sensory) || startingMode(),
  );

  // focus builds on calm, so it gets both classes
  useEffect(() => {
    const root = window.document.documentElement;
    root.classList.toggle("calm", sensory !== "vivid");
    root.classList.toggle("focus", sensory === "focus");
  }, [sensory]);

  const value = {
    sensory,
    setSensory: (sensory: Sensory) => {
      localStorage.setItem(storageKey, sensory);
      setSensory(sensory);
    },
  };

  return <SensoryProviderContext.Provider value={value}>{children}</SensoryProviderContext.Provider>;
}

export const useSensory = () => {
  const context = useContext(SensoryProviderContext);

  if (context === undefined) throw new Error("useSensory must be used within a SensoryProvider");

  return context;
};
