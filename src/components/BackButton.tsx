import { useNavigate } from "react-router-dom";

import { Button } from "@/components/ui/button";
import { cn } from "cn";

type Props = {
  to?: string;
  label?: string;
  className?: string;
  onClick?: () => void;
};

export default function BackButton({ to, label = "Back", className, onClick }: Props) {
  const navigate = useNavigate();
  const goBack = () => {
    onClick?.();
    if (to) navigate(to);
    else navigate(-1);
  };

  return (
    <Button
      type="button"
      onClick={goBack}
      aria-label={`Go back: ${label}`}
      variant="text"
      className={cn("group mb-4 gap-2 no-underline", className)}
    >
      <span aria-hidden="true">←</span>
      <span className="underline decoration-2 underline-offset-4 group-hover:decoration-4">
        {label}
      </span>
    </Button>
  );
}
