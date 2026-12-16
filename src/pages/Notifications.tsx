import { Link, useNavigate } from "react-router-dom";

import { useMarkAllRead, useMarkRead, useNotifications } from "@/apis/notifications";
import { DashboardEmpty } from "@/components/Dashboard";
import ErrorState from "@/components/ErrorState";
import { PageContainer, PageHeader, PageTitle } from "@/components/page";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/context/AuthContext";
import { getUserFriendlyMessage } from "@/lib/errorHandler";
import { cn } from "@/lib/utils";
import { relativeTime } from "@/pages/course-chat/utils";
import type { Notification } from "@/services/notificationService";

export default function Notifications() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const list = useNotifications(user?.id);
  const markRead = useMarkRead(user?.id);
  const markAll = useMarkAllRead(user?.id);
  const hasUnread = list.data?.some((n) => !n.read_at);

  const open = (n: Notification) => {
    if (!n.read_at) markRead.mutate({ id: n.id, type: n.type });
    if (n.link) navigate(n.link);
  };

  const body = () => {
    if (list.error) {
      return (
        <ErrorState message={getUserFriendlyMessage(list.error)} onRetry={() => list.refetch()} />
      );
    }
    if (!list.data) {
      return (
        <>
          <p role="status" className="sr-only">
            Loading your notifications...
          </p>
          <div aria-hidden="true" className="flex flex-col gap-3">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-20 rounded-3xl" />
            ))}
          </div>
        </>
      );
    }
    if (!list.data.length) return <DashboardEmpty text="Nothing new. You're all caught up." />;

    return (
      <ul className="flex flex-col gap-3">
        {list.data.map((n) => (
          <li key={n.id}>
            <button
              type="button"
              onClick={() => open(n)}
              className={cn(
                "flex w-full flex-col gap-1 rounded-3xl border-2 border-edge p-5 text-left",
                n.read_at ? "bg-background" : "bg-muted",
              )}
            >
              <span className={cn("text-lg", !n.read_at && "font-bold")}>
                {!n.read_at && <span className="sr-only">Unread. </span>}
                {n.title}
              </span>
              {n.body && <span className="text-muted-foreground">{n.body}</span>}
              <span className="text-sm text-muted-foreground">{relativeTime(n.created_at)}</span>
            </button>
          </li>
        ))}
      </ul>
    );
  };

  return (
    <PageContainer>
      <PageHeader>
        <PageTitle>Notifications</PageTitle>
        <div className="flex items-center gap-6">
          <Button
            variant="text"
            disabled={!hasUnread || markAll.isPending}
            onClick={() => markAll.mutate()}
          >
            Mark all as read
          </Button>
          <Button asChild variant="text">
            <Link to="/settings/notifications">Settings</Link>
          </Button>
        </div>
      </PageHeader>
      {body()}
    </PageContainer>
  );
}
