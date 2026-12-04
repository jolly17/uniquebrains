import { useNavigate } from "react-router-dom";

import { cn } from "@/lib/utils";

const VARIANTS = {
  default: {
    button:
      "mb-4 py-2 text-[1rem] text-(--primary-color) hover:text-[#5a3fd6] hover:underline active:text-[#4c35b8] max-md:mb-3 max-md:py-1.5 max-md:text-[0.9375rem] max-xs:text-[0.875rem] pointer-coarse:px-2 pointer-coarse:py-3",
    arrow: "group-hover:-translate-x-[3px]",
  },
  light: {
    button:
      "mb-5 py-2 text-[1rem] text-white opacity-90 hover:opacity-100 focus-visible:outline-white max-md:mb-3 max-md:py-1.5 max-md:text-[0.9375rem] max-xs:text-[0.875rem] pointer-coarse:px-2 pointer-coarse:py-3",
    arrow: "group-hover:-translate-x-[3px]",
  },
  filled: {
    button:
      "mb-6 rounded-lg bg-linear-135 from-[#667eea] to-[#764ba2] px-5 py-2.5 text-[0.875rem] text-white shadow-[0_2px_8px_rgba(102,126,234,0.25)] hover:shadow-[0_4px_12px_rgba(102,126,234,0.35)] focus-visible:outline-[#764ba2] active:translate-y-px active:shadow-[0_2px_6px_rgba(102,126,234,0.25)] max-tablet:px-4 max-tablet:py-2 max-tablet:text-[0.8125rem] max-md:mb-5 max-xs:mb-4 max-xs:px-3.5 max-xs:py-[7px] max-xs:text-[0.75rem] pointer-coarse:px-5 pointer-coarse:py-3",
    arrow: "group-hover:-translate-x-1",
  },
};

type Props = {
  to?: string;
  label?: string;
  variant?: keyof typeof VARIANTS;
  className?: string;
  onClick?: () => void;
};

export default function BackButton({
  to,
  label = "Back",
  variant = "default",
  className,
  onClick,
}: Props) {
  const navigate = useNavigate();
  const v = VARIANTS[variant];

  const goBack = () => {
    onClick?.();
    if (to) navigate(to);
    else navigate(-1);
  };

  return (
    <button
      type="button"
      onClick={goBack}
      aria-label={`Go back: ${label}`}
      className={cn(
        "group inline-flex cursor-pointer items-center gap-2 font-semibold no-underline transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--primary-color) pointer-coarse:min-h-11 pointer-coarse:min-w-11",
        variant !== "filled" && "bg-transparent p-0 focus-visible:rounded",
        v.button,
        className,
      )}
    >
      <span
        aria-hidden="true"
        className={cn("text-[1.1em] transition-transform duration-200", v.arrow)}
      >
        ←
      </span>
      <span>{label}</span>
    </button>
  );
}
