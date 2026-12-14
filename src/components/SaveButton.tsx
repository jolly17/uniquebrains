import { Bookmark } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";

import { useIsSaved, useToggleSaved } from "@/apis/saved";
import { Toggle } from "@/components/ui/toggle";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/utils";
import type { SavedRef } from "@/services/savedService";

export default function SaveButton({
  courseId,
  resourceId,
  className,
}: SavedRef & { className?: string }) {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const { pathname, search } = useLocation();
  const { data: saved = false, isLoading } = useIsSaved({ courseId, resourceId }, user?.id);
  const toggle = useToggleSaved(user?.id);

  const onPressedChange = (next: boolean) => {
    // ignored rather than disabled, so keyboard focus stays put
    if (loading || isLoading || toggle.isPending) return;
    if (!user) return navigate("/login", { state: { from: pathname + search } });
    toggle.mutate({ courseId, resourceId, saved: next });
  };

  return (
    <Toggle
      variant="chip"
      size="lg"
      pressed={saved}
      onPressedChange={onPressedChange}
      className={cn("bg-card text-base", className)}
    >
      <Bookmark aria-hidden="true" className={cn(saved && "fill-current")} />
      {saved ? "Saved" : "Save"}
    </Toggle>
  );
}
