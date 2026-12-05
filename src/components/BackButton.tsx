import { ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";

import { Button } from "@/components/ui/button";
import { BTN_LIP } from "@/lib/styles";
import { cn } from "@/lib/utils";

type Props = {
  to?: string;
  label?: string;
  variant?: "default" | "light" | "filled";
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

  const goBack = () => {
    onClick?.();
    if (to) navigate(to);
    else navigate(-1);
  };

  return (
    <Button
      type="button"
      variant={variant === "filled" ? "default" : "ghost"}
      onClick={goBack}
      aria-label={`Go back: ${label}`}
      className={cn(
        "mb-6 -ml-3 text-base font-extrabold",
        variant === "default" && "text-(--brand-ink)",
        variant === "light" && "text-(--muted-ink)",
        variant === "filled" && cn("ml-0", BTN_LIP.default),
        className,
      )}
    >
      <ArrowLeft />
      {label}
    </Button>
  );
}
