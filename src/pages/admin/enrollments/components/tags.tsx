import { Badge } from "@/components/ui/badge";

export function Tags({ items, className }: { items?: string[]; className: string }) {
  if (!items?.length) return <span className="text-muted-foreground">-</span>;
  return (
    <div className="flex max-w-48 flex-wrap gap-1">
      {items.slice(0, 2).map((t, i) => (
        <Badge key={i} className={className}>
          {t}
        </Badge>
      ))}
      {items.length > 2 && <Badge variant="outline">+{items.length - 2}</Badge>}
    </div>
  );
}
