import "@fontsource-variable/fredoka";

import { cn } from "@/lib/utils";

// big decorative footer word, lettered like the logo (rounded caps, small dotted i's)
export default function Wordmark({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-block font-['Fredoka_Variable',var(--font-family)] text-[13.7cqw] leading-none font-bold whitespace-nowrap",
        className,
      )}
    >
      UNiQUE BRAiNS
    </span>
  );
}
