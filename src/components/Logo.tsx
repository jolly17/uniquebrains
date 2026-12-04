import { useState } from "react";

import { cn } from "@/lib/utils";

const SIZES = { small: "h-[50px]", medium: "h-20", large: "h-[100px]" };

export default function Logo({ size = "medium" }: { size?: keyof typeof SIZES }) {
  const [failed, setFailed] = useState(false);

  return (
    <div className="flex items-center">
      {failed ? (
        <span className="bg-linear-135 from-[#7c3aed] to-[#6978e1] bg-clip-text text-[1.5rem] font-bold text-transparent">
          UniqueBrains
        </span>
      ) : (
        <img
          src={`${import.meta.env.BASE_URL}uniquebrains-logo.png.png`}
          alt="UniqueBrains"
          className={cn("w-auto bg-transparent", SIZES[size])}
          onError={() => setFailed(true)}
        />
      )}
    </div>
  );
}
