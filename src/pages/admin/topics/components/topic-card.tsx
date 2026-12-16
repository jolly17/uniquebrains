import { Star } from "lucide-react";

import { ADMIN_CARD } from "@/components/admin/AdminUI";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { Topic } from "@/services/adminTopicService";

const FALLBACK_IMG = "https://uniquebrains.org/uniquebrains-logo.png.png";

export function TopicCard({
  topic: t,
  onEditDetails,
  onEditImage,
  onToggleFeatured,
  onDelete,
}: {
  topic: Topic;
  onEditDetails: () => void;
  onEditImage: () => void;
  onToggleFeatured: () => void;
  onDelete: () => void;
}) {
  return (
    <div
      className={cn(ADMIN_CARD, "flex flex-col items-start gap-4 p-4 sm:p-6 md:flex-row md:gap-6")}
    >
      <div className="h-36 w-full shrink-0 overflow-hidden rounded-lg md:h-24 md:w-48">
        <img
          src={t.cover_image_url ?? undefined}
          alt={t.name}
          loading="lazy"
          onError={(e) => (e.currentTarget.src = FALLBACK_IMG)}
          className="size-full object-cover"
        />
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <h2 className="text-xl font-bold break-words text-foreground">{t.name}</h2>
        <p className="text-muted-foreground">{t.description}</p>
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <span className="font-mono break-all text-muted-foreground">Slug: {t.slug}</span>
          <StatusBadge tone={t.is_featured ? "info" : "neutral"}>
            {t.is_featured && <Star aria-hidden="true" />}
            {t.is_featured ? "Featured" : "Not featured"}
          </StatusBadge>
        </div>
      </div>
      <div className="flex w-full flex-wrap gap-2 md:w-auto md:max-w-48 md:flex-col">
        <Button
          type="button"
          onClick={onEditDetails}
          variant="outline"
          size="sm"
          className="max-md:flex-1"
        >
          Edit details
        </Button>
        <Button
          type="button"
          onClick={onEditImage}
          variant="outline"
          size="sm"
          className="max-md:flex-1"
        >
          Change image
        </Button>
        <Button
          type="button"
          onClick={onToggleFeatured}
          variant="secondary"
          size="sm"
          className="max-md:flex-1"
        >
          {t.is_featured ? "Unfeature" : "Feature"}
        </Button>
        <Button
          type="button"
          onClick={onDelete}
          variant="destructive"
          size="sm"
          className="max-md:flex-1"
        >
          Delete
        </Button>
      </div>
    </div>
  );
}
