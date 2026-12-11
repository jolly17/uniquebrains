import { useNavigate } from "react-router-dom";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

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
      variant="link"
      className={cn("mb-4 gap-2", className)}
    >
      <span aria-hidden="true">←</span>
      <span>{label}</span>
    </Button>
  );
}
