import type { ComponentProps } from "react";

import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

// id, ref and aria props land on the hour picker
type Props = Pick<
  ComponentProps<"button">,
  "id" | "ref" | "onBlur" | "aria-describedby" | "aria-invalid"
> & {
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
};

const HOURS = Array.from({ length: 12 }, (_, i) => String(i + 1));
const MINUTES = ["00", "15", "30", "45"];

// "HH:mm" in 24h <-> hour / minute / AM-PM pickers
function split(value: string) {
  if (!value) return { hour: "12", minute: "00", period: "PM" };
  const [hh, minute] = value.split(":");
  const h = parseInt(hh, 10);
  return { hour: String(h % 12 || 12), minute, period: h < 12 ? "AM" : "PM" };
}

export default function TimeInput({ value, onChange, required, ...trigger }: Props) {
  const { hour, minute, period } = split(value);

  const set = (next: Partial<ReturnType<typeof split>>) => {
    const t = { hour, minute, period, ...next };
    const h = (parseInt(t.hour, 10) % 12) + (t.period === "PM" ? 12 : 0);
    onChange(`${String(h).padStart(2, "0")}:${t.minute}`);
  };

  const pick = (key: "hour" | "minute", current: string, list: string[]) => (
    <Select value={current} onValueChange={(v) => set({ [key]: v })} required={required}>
      <SelectTrigger
        {...(key === "hour" ? trigger : {})}
        aria-label={key}
        className="w-20 data-[size=default]:h-10"
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {list.map((v) => (
          <SelectItem key={v} value={v}>
            {v}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );

  return (
    <div className="flex flex-wrap items-center gap-2">
      {pick("hour", hour, HOURS)}
      <span className="text-muted-foreground">:</span>
      {pick("minute", minute, MINUTES)}
      <div className="flex gap-1">
        {["AM", "PM"].map((p) => (
          <Button
            key={p}
            type="button"
            className="h-10"
            variant={period === p ? "default" : "outline"}
            onClick={() => set({ period: p })}
          >
            {p}
          </Button>
        ))}
      </div>
    </div>
  );
}
