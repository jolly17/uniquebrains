import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const TONES = {
  good: "bg-success/10 text-success",
  bad: "bg-destructive/10 text-destructive",
  info: "bg-primary/10 text-primary",
  neutral: "bg-secondary text-secondary-foreground",
} as const;
export type Tone = keyof typeof TONES;

// small coloured pill for statuses
export function StatusBadge({
  tone = "neutral",
  className,
  children,
}: {
  tone?: Tone;
  className?: string;
  children: React.ReactNode;
}) {
  return <Badge className={cn(TONES[tone], "capitalize", className)}>{children}</Badge>;
}
