import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { CHIP } from "@/lib/styles";

const HOURS = Array.from({ length: 12 }, (_, i) => String(i + 1));
const MINUTES = ["00", "15", "30", "45"];

// "HH:mm" in 24h <-> hour / minute / AM-PM pickers
function split(value: string) {
  if (!value) return { hour: "12", minute: "00", period: "PM" };
  const [hh, minute] = value.split(":");
  const h = parseInt(hh, 10);
  return { hour: String(h % 12 || 12), minute, period: h < 12 ? "AM" : "PM" };
}

export default function TimeInput({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  const { hour, minute, period } = split(value);

  const set = (next: Partial<ReturnType<typeof split>>) => {
    const t = { hour, minute, period, ...next };
    const h = (parseInt(t.hour, 10) % 12) + (t.period === "PM" ? 12 : 0);
    onChange(`${String(h).padStart(2, "0")}:${t.minute}`);
  };

  return (
    <div className="flex items-center gap-2">
      <Select value={hour} onValueChange={(v) => set({ hour: v })}>
        <SelectTrigger className="w-20" aria-label="Hour">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {HOURS.map((h) => (
            <SelectItem key={h} value={h}>
              {h}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <span className="font-bold text-(--muted-ink)">:</span>
      <Select value={minute} onValueChange={(v) => set({ minute: v })}>
        <SelectTrigger className="w-20" aria-label="Minute">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {MINUTES.map((m) => (
            <SelectItem key={m} value={m}>
              {m}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <ToggleGroup
        type="single"
        value={period}
        onValueChange={(p) => p && set({ period: p })}
        className="ml-1 gap-2 pb-1"
      >
        {["AM", "PM"].map((p) => (
          <ToggleGroupItem key={p} value={p} className={CHIP}>
            {p}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </div>
  );
}
