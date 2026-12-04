import { cn } from "@/lib/utils";

const LABELS: Record<string, string> = {
  autism: "Autism Spectrum",
  adhd: "ADHD",
  dyslexia: "Dyslexia",
  dysgraphia: "Dysgraphia",
  dyscalculia: "Dyscalculia",
  other: "Other",
};

const COLORS: Record<string, string> = {
  autism: "#4A90E2",
  adhd: "#F5A623",
  dyslexia: "#7ED321",
  dysgraphia: "#9013FE",
  dyscalculia: "#FF6B6B",
  other: "#6C757D",
};

const SIZES = {
  small: "px-2 py-0.5 text-[0.625rem]",
  medium: "px-3 py-1 text-[0.75rem] max-md:px-2 max-md:py-0.5 max-md:text-[0.625rem]",
  large: "px-4 py-1.5 text-[0.875rem] max-md:px-2 max-md:py-0.5 max-md:text-[0.625rem]",
};

type Props = {
  profile?: string[] | null;
  size?: keyof typeof SIZES;
  showLabel?: boolean;
};

export default function NeurodiversityBadges({
  profile,
  size = "medium",
  showLabel = true,
}: Props) {
  if (!profile?.length) return null;
  const small = size === "small";

  return (
    <div className={cn("flex flex-col", small ? "gap-1" : "gap-2")}>
      {showLabel && (
        <span className="text-[0.875rem] font-medium text-[#6b7280]">Neurodiversity Profile:</span>
      )}
      <div className={cn("flex flex-wrap max-md:gap-1", small ? "gap-1" : "gap-2")}>
        {profile.map((item, i) => (
          <span
            key={i}
            style={{ backgroundColor: COLORS[item] ?? COLORS.other }}
            className={cn(
              "inline-block rounded-2xl font-medium tracking-[0.025em] whitespace-nowrap text-white uppercase hover:-translate-y-px hover:shadow-[0_2px_4px_rgba(0,0,0,0.1)] hover:transition-all hover:duration-200",
              SIZES[size],
            )}
          >
            {LABELS[item] ?? item}
          </span>
        ))}
      </div>
    </div>
  );
}
