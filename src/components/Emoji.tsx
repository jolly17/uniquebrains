import { Icon, type IconifyIcon } from "@iconify/react";

import { cn } from "@/lib/utils";

// fluent emoji from @iconify-icons/fluent-emoji-flat, always next to a word so screen readers skip it
export default function Emoji({
  icon,
  size = 48,
  className,
  style,
}: {
  icon: IconifyIcon;
  size?: number;
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <Icon
      icon={icon}
      ssr
      width={size}
      height={size}
      aria-hidden
      className={cn("shrink-0", className)}
      style={style}
    />
  );
}

// big decorative emoji cropped by a band's edge. drifts in vivid, sits small and still in calm, gone in focus.
// position it with className (absolute + top/left/right/bottom), seed keeps neighbours out of step
export function FloatingEmoji({
  icon,
  size = 240,
  seed = 0,
  className,
}: {
  icon: IconifyIcon;
  size?: number;
  seed?: number;
  className?: string;
}) {
  return (
    <Emoji
      icon={icon}
      size={size}
      className={cn(
        "pointer-events-none absolute animate-drift transition-transform duration-500 motion-reduce:animate-none calm:scale-50 calm:animate-none focus-mode:hidden",
        className,
      )}
      style={{ animationDelay: `-${seed * 1.7}s`, animationDuration: `${4.5 + (seed % 3)}s` }}
    />
  );
}
