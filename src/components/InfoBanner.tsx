import type { ReactNode } from "react";

import { INFO_BANNER } from "@/lib/styles";

export default function InfoBanner({ icon, children }: { icon?: boolean; children: ReactNode }) {
  return (
    <div className={INFO_BANNER}>
      {icon && <span className="shrink-0 text-[1.25rem]">ℹ️</span>}
      <p>{children}</p>
    </div>
  );
}
