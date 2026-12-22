import { useFollows, useToggleFollow } from "@/apis/follows";
import { useNotificationSettings, useSaveNotificationSetting } from "@/apis/notifications";
import { Link } from "react-router-dom";

import ErrorState from "@/components/ErrorState";
import { PageContainer, PageDescription, PageHeader, PageTitle } from "@/components/page";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/context/AuthContext";
import { getUserFriendlyMessage } from "@/lib/errorHandler";
import { TEXT_LINK, TAP } from "@/lib/styles";
import { CHANNEL_LABELS, CHANNELS, channelSchema, TYPE_LABELS } from "@/schema/notifications";

export default function NotificationSettings() {
  const { user } = useAuth();
  const settings = useNotificationSettings(user?.id);
  const save = useSaveNotificationSetting(user?.id);
  const follows = useFollows(user?.id);
  const unfollow = useToggleFollow(user?.id);

  const body = () => {
    if (settings.error) {
      return (
        <ErrorState
          message={getUserFriendlyMessage(settings.error)}
          onRetry={() => settings.refetch()}
        />
      );
    }
    if (!settings.data) {
      return (
        <div aria-hidden="true" className="flex flex-col gap-4">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-16 rounded-3xl" />
          ))}
        </div>
      );
    }
    return (
      <ul className="flex flex-col gap-4">
        {settings.data
          .filter(({ type }) => type in TYPE_LABELS)
          .map(({ type, channel }) => (
            <li
              key={type}
              className="flex flex-col gap-3 rounded-3xl border-2 border-edge p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5"
            >
              <div>
                <Label htmlFor={`pref-${type}`} className="text-lg font-bold">
                  {TYPE_LABELS[type].label}
                </Label>
                <p className="text-muted-foreground">{TYPE_LABELS[type].hint}</p>
              </div>
              <Select
                value={channel}
                onValueChange={(v) => save.mutate({ type, channel: channelSchema.parse(v) })}
              >
                <SelectTrigger id={`pref-${type}`} className="w-full sm:w-56">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CHANNELS.map((c) => (
                    <SelectItem key={c} value={c}>
                      {CHANNEL_LABELS[c]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </li>
          ))}
      </ul>
    );
  };

  return (
    <PageContainer>
      <PageHeader>
        <PageTitle>Notification settings</PageTitle>
        <PageDescription>
          Choose how loud each one is. We keep it quiet unless it matters.
        </PageDescription>
      </PageHeader>
      {body()}
      <section aria-labelledby="following-heading" className="mt-12">
        <h2 id="following-heading" className="text-2xl font-bold">
          Following
        </h2>
        <p className="mb-4 text-muted-foreground">
          Topics, course categories and questions you follow. We tell you when something new
          appears.
        </p>
        {follows.error ? (
          <ErrorState
            message={getUserFriendlyMessage(follows.error)}
            onRetry={() => follows.refetch()}
          />
        ) : !follows.data ? (
          <Skeleton aria-hidden="true" className="h-16 rounded-3xl" />
        ) : follows.data.length === 0 ? (
          <p>You are not following anything yet.</p>
        ) : (
          <ul className="flex flex-col gap-4">
            {follows.data.map((f) => (
              <li
                key={`${f.kind}-${f.target}`}
                className="flex items-center justify-between gap-3 rounded-3xl border-2 border-edge p-5"
              >
                <Link to={f.link} className={`min-w-0 truncate ${TEXT_LINK} ${TAP}`}>
                  {f.label}
                </Link>
                <Button
                  variant="outline"
                  size="pill"
                  aria-label={`Unfollow ${f.label}`}
                  disabled={unfollow.isPending}
                  onClick={() =>
                    unfollow.mutate({ kind: f.kind, target: f.target, following: false })
                  }
                >
                  Unfollow
                </Button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </PageContainer>
  );
}
