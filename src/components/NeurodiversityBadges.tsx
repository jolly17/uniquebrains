import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const LABELS: Record<string, string> = {
  autism: "Autism spectrum",
  adhd: "ADHD",
  dyslexia: "Dyslexia",
  dysgraphia: "Dysgraphia",
  dyscalculia: "Dyscalculia",
  other: "Other",
};

const SIZES = {
  small: "px-2 py-0.5 text-xs",
  medium: "px-3 py-1 text-sm",
  large: "px-4 py-1.5 text-base",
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
        <span className="text-sm font-medium text-muted-foreground">Neurodiversity profile</span>
      )}
      <div className={cn("flex flex-wrap", small ? "gap-1" : "gap-2")}>
        {profile.map((item, i) => (
          <Badge
            key={i}
            variant="secondary"
            className={cn("font-semibold break-words", SIZES[size])}
          >
            {LABELS[item] ?? item}
          </Badge>
        ))}
      </div>
    </div>
  );
}
