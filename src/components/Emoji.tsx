import { Icon, type IconifyIcon } from "@iconify/react";

import { cn } from "cn";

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

// decorative emoji cropped by a band's edge. sits still in vivid, small in calm, gone in focus.
// position it with className (absolute + top/left/right/bottom)
export function FloatingEmoji({
  icon,
  size = 240,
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
        "pointer-events-none absolute transition-transform duration-500 calm:scale-50 focus-mode:hidden",
        className,
      )}
    />
  );
}
