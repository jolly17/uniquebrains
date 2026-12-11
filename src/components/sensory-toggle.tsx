import { SENSORY_MODES, useSensory, type Sensory } from "@/components/sensory-provider";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

export function SensoryToggle() {
  const { sensory, setSensory } = useSensory();

  return (
    <div className="flex items-center gap-2">
      <Popover>
        <PopoverTrigger className="cursor-pointer text-sm font-bold text-muted-foreground underline underline-offset-4">
          Sensory
        </PopoverTrigger>
        <PopoverContent className="w-80 divide-y divide-border">
          {SENSORY_MODES.map((m) => (
            <div key={m.value} className="py-2 first:pt-0">
              <p className="font-bold">{m.label}</p>
              <p className="text-sm text-muted-foreground">{m.description}</p>
            </div>
          ))}
          <p className="pt-2 text-sm text-muted-foreground">
            If your device is set to reduce motion, we start you in Calm.
          </p>
        </PopoverContent>
      </Popover>

      <ToggleGroup
        type="single"
        value={sensory}
        // radix sends "" when the active item is clicked again, keep the current mode then
        onValueChange={(v) => v && setSensory(v as Sensory)}
        aria-label="Sensory mode"
        className="rounded-full bg-muted p-1"
      >
        {SENSORY_MODES.map((m) => (
          <ToggleGroupItem
            key={m.value}
            value={m.value}
            className="rounded-full! px-3 text-sm font-bold data-[state=on]:bg-primary data-[state=on]:text-primary-foreground"
          >
            {m.label}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </div>
  );
}
