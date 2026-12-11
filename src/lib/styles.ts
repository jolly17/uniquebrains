// class strings for looks that repeat across pages

// redesign: white card, ink edge, hard offset shadow (calm flattens it, focus drops it)
export const CARD = "rounded-3xl border-2 border-edge bg-card text-card-foreground shadow-hard";

// pill button with a pressed lip, goes on a shadcn <Button> or a <Link>
export const PILL =
  "inline-flex h-auto items-center justify-center gap-2 rounded-full px-6 py-3 text-base font-bold shadow-[inset_0_-4px_0_rgb(0_0_0/0.3)] calm:shadow-none";

// secondary actions are bold underlined text, not a second button
export const TEXT_LINK = "font-bold underline decoration-2 underline-offset-4 hover:decoration-4";

// rounded chip with the ink fill when picked, for filters and pickers
export const CHIP_PILL =
  "rounded-full border border-border px-4 py-2 font-bold data-[state=on]:border-primary data-[state=on]:bg-primary data-[state=on]:text-primary-foreground";

// big page and section headings
export const DISPLAY = "text-5xl leading-none font-bold tracking-tight text-balance md:text-7xl";
export const HEADING = "text-3xl leading-tight font-bold tracking-tight md:text-4xl";

// muted note box under course tab headings
export const INFO_BANNER =
  "mb-4 flex items-start gap-3 rounded-xl border border-border bg-muted p-4 text-foreground [&_p]:m-0 [&_p]:leading-relaxed";
