import { useNavigate } from "react-router-dom";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Command,
  CommandEmpty,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { cn } from "cn";

export type TopicItem = {
  id: string;
  slug: string;
  name: string;
  cover_image_url?: string | null;
  question_count?: number;
};

// filterable topic list, picking one goes to `to(topic)`
export function TopicCommand({
  topics,
  to,
  showCount = true,
  className,
}: {
  topics: TopicItem[];
  to: (t: TopicItem) => string;
  showCount?: boolean;
  className?: string;
}) {
  const navigate = useNavigate();
  return (
    <Command className={cn("bg-transparent", className)}>
      <CommandInput placeholder="Filter topics" aria-label="Filter topics" className="text-base" />
      <CommandList className="max-h-[min(24rem,40dvh)]">
        <CommandEmpty className="text-base">No topics match.</CommandEmpty>
        {topics.map((t) => (
          <CommandItem
            key={t.id}
            value={t.name}
            onSelect={() => navigate(to(t))}
            className="gap-3 py-2 text-base"
          >
            <Avatar className="size-7">
              <AvatarImage src={t.cover_image_url ?? undefined} alt="" />
              <AvatarFallback>{t.name[0]}</AvatarFallback>
            </Avatar>
            <span className="min-w-0 flex-1 truncate font-bold">{t.name}</span>
            {showCount && <span className="text-muted-foreground">{t.question_count ?? 0}</span>}
          </CommandItem>
        ))}
      </CommandList>
    </Command>
  );
}
