import { SENSORY_MODES, useSensory, type Sensory } from "@/components/sensory-provider";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

export function SensoryToggle() {
  const { sensory, setSensory } = useSensory();

  return (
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
          title={m.description}
          className="rounded-full! px-2.5 pointer-coarse:h-11 text-sm font-bold data-[state=on]:bg-primary data-[state=on]:text-primary-foreground"
        >
          {m.label}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}
