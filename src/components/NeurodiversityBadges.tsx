import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const LABELS: Record<string, string> = {
  autism: "Autism Spectrum",
  adhd: "ADHD",
  dyslexia: "Dyslexia",
  dysgraphia: "Dysgraphia",
  dyscalculia: "Dyscalculia",
  other: "Other",
};

const SIZES = {
  small: "px-2.5 py-0.5 text-sm",
  medium: "px-3 py-1 text-sm",
  large: "px-4 py-1.5 text-base",
};

type Props = {
  profile?: string[] | null;
  size?: keyof typeof SIZES;
  showLabel?: boolean;
};

// one calm style for every type, so text always has the same contrast
export default function NeurodiversityBadges({
  profile,
  size = "medium",
  showLabel = true,
}: Props) {
  if (!profile?.length) return null;

  return (
    <div className="flex flex-col gap-2">
      {showLabel && (
        <span className="text-base font-semibold text-(--muted-ink)">Neurodiversity Profile:</span>
      )}
      <div className="flex flex-wrap gap-2">
        {profile.map((item) => (
          <Badge
            key={item}
            variant="outline"
            className={cn(
              "h-auto rounded-full border-(--line) bg-(--sec-tint) font-bold whitespace-nowrap text-(--ink)",
              SIZES[size],
            )}
          >
            {LABELS[item] ?? item}
          </Badge>
        ))}
      </div>
    </div>
  );
}
