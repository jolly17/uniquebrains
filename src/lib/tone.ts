import type { CSSProperties } from "react";

// accent pair for gradient pieces, read back as --tone / --tone-to
export const tone = (from: string, to = from) =>
  ({ "--tone": from, "--tone-to": to }) as CSSProperties;
