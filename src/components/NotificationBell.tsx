import { Bell } from "lucide-react";
import { Link } from "react-router-dom";

import { useUnreadCount } from "@/apis/notifications";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";

export default function NotificationBell() {
  const { user } = useAuth();
  const { data: unread = 0 } = useUnreadCount(user?.id);
  if (!user) return null;

  return (
    <Button asChild variant="ghost" size="icon" className="relative">
      <Link
        to="/notifications"
        aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"}
      >
        <Bell className="size-6" />
        {unread > 0 && (
          // no pulse, and a plain badge instead of red in calm and focus
          <span
            aria-hidden="true"
            className="absolute top-0 right-0 flex min-w-5 items-center justify-center rounded-full bg-destructive px-1 text-xs font-bold text-white calm:bg-foreground calm:text-background focus-mode:bg-foreground focus-mode:text-background"
          >
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </Link>
    </Button>
  );
}
