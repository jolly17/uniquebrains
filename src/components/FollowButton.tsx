import { Bell } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";

import { useIsFollowing, useToggleFollow } from "@/apis/follows";
import { Toggle } from "@/components/ui/toggle";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/utils";
import type { FollowRef } from "@/services/followService";

export default function FollowButton({
  kind,
  target,
  label = "Follow",
  className,
}: FollowRef & { label?: string; className?: string }) {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const { pathname, search } = useLocation();
  const { data: following = false, isLoading } = useIsFollowing({ kind, target }, user?.id);
  const toggle = useToggleFollow(user?.id);

  const onPressedChange = (next: boolean) => {
    // ignored rather than disabled, so keyboard focus stays put
    if (loading || isLoading || toggle.isPending) return;
    if (!user) return navigate("/login", { state: { from: pathname + search } });
    toggle.mutate({ kind, target, following: next });
  };

  return (
    <Toggle
      variant="chip"
      size="lg"
      pressed={following}
      onPressedChange={onPressedChange}
      className={cn("bg-card text-base", className)}
    >
      <Bell aria-hidden="true" className={cn(following && "fill-current")} />
      {following ? "Following" : label}
    </Toggle>
  );
}
