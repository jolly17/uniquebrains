import type { IconifyIcon } from "@iconify/react";

import Emoji from "@/components/Emoji";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

export function FilterGroup({
  label,
  value,
  onChange,
  items,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  items: { value: string; label: string; icon?: IconifyIcon }[];
}) {
  return (
    <div className="flex flex-col gap-2.5">
      <strong id={`filter-${label}`} className="text-lg">
        {label}
      </strong>
      <ToggleGroup
        type="single"
        aria-labelledby={`filter-${label}`}
        value={value}
        onValueChange={(v) => v && onChange(v)}
        spacing={2}
        className="flex flex-wrap justify-start gap-2"
      >
        {items.map((i) => (
          <ToggleGroupItem key={i.value} value={i.value} variant="chip" className="h-auto gap-2">
            {i.icon && <Emoji icon={i.icon} size={20} />}
            {i.label}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </div>
  );
}
