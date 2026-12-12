import { Check, ChevronDown } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { CHIP_PILL } from "@/lib/styles";
import { cn } from "@/lib/utils";

export type ComboOption = { value: string; label: string; count?: number };

// searchable multi select, stays open so several can be ticked
export function MultiCombobox({
  label,
  options,
  value,
  onValueChange,
}: {
  label: string;
  options: ComboOption[];
  value: string[];
  onValueChange: (value: string[]) => void;
}) {
  const toggle = (v: string) =>
    onValueChange(value.includes(v) ? value.filter((x) => x !== v) : [...value, v]);

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          className={cn(CHIP_PILL, "h-auto border-2 border-edge px-4 py-2 text-base")}
        >
          {label}
          {value.length > 0 && ` (${value.length})`}
          <ChevronDown aria-hidden="true" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-80 max-w-[90vw] p-0">
        {/* plain substring match, cmdk's fuzzy default lets "occu" match "counselling" */}
        <Command
          filter={(v, search, keywords) =>
            [v, ...(keywords ?? [])].join(" ").toLowerCase().includes(search.toLowerCase()) ? 1 : 0
          }
        >
          <CommandInput
            placeholder={`Search ${label.toLowerCase()}`}
            aria-label={`Search ${label.toLowerCase()}`}
            className="text-base"
          />
          <CommandList className="max-h-72">
            <CommandEmpty className="p-4 text-base">Nothing matches.</CommandEmpty>
            {options.map((o) => (
              <CommandItem
                key={o.value}
                value={o.value}
                keywords={[o.label]}
                onSelect={() => toggle(o.value)}
                aria-checked={value.includes(o.value)}
                className="gap-3 py-2 text-base"
              >
                <Check
                  aria-hidden="true"
                  className={cn("size-4", !value.includes(o.value) && "opacity-0")}
                />
                <span className="flex-1">{o.label}</span>
                {o.count !== undefined && <span className="text-muted-foreground">{o.count}</span>}
              </CommandItem>
            ))}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
