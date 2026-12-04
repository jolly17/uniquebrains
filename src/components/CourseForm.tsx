import { WEEKDAYS } from "@/lib/courseForm";
import { BTN_PRIMARY, BTN_SECONDARY } from "@/lib/styles";
import { cn } from "@/lib/utils";

export function Options({ list }: { list: [string, string][] }) {
  return list.map(([value, label]) => (
    <option key={value} value={value}>
      {label}
    </option>
  ));
}

const DAY =
  "h-12 w-12 min-w-[60px] cursor-pointer rounded-lg border-2 border-[#e5e7eb] bg-white px-5 py-3 text-[0.9rem] font-medium text-(--text-primary) transition-all duration-200 hover:bg-[rgba(79,70,229,0.05)] dark:border-[#4b5563] dark:bg-[#374151] dark:text-[#e5e7eb] max-md:min-h-11 max-md:min-w-[45px] max-md:flex-1 max-md:px-2 max-md:text-[0.875rem] max-sm:h-10 max-sm:w-10";
const DAY_ON =
  "border-[#3b82f6] bg-[#3b82f6] text-white hover:bg-[#3b82f6] dark:border-[#4f46e5] dark:bg-[#4f46e5] dark:text-white";

export function DayPicker({
  selected,
  onToggle,
  short,
}: {
  selected: string[];
  onToggle: (day: string) => void;
  // single letters with tighter padding, the edit page's look
  short?: boolean;
}) {
  return (
    <div className="mb-2 flex flex-wrap gap-2">
      {WEEKDAYS.map((day) => (
        <button
          key={day}
          type="button"
          onClick={() => onToggle(day)}
          className={cn(
            DAY,
            short && "px-3 py-2 text-[0.9rem] max-md:px-3 max-md:text-[0.9rem]",
            selected.includes(day) && DAY_ON,
          )}
        >
          {short ? day[0] : day.slice(0, 3)}
        </button>
      ))}
    </div>
  );
}

export function FormActions({
  onCancel,
  busy,
  label,
  busyLabel,
}: {
  onCancel: () => void;
  busy: boolean;
  label: string;
  busyLabel: string;
}) {
  return (
    <div className="mt-8 flex justify-end gap-4 border-t-2 border-[#f0f0f0] pt-6 max-md:flex-col dark:border-[#374151]">
      <button type="button" onClick={onCancel} className={cn(BTN_SECONDARY, "min-w-[120px]")}>
        Cancel
      </button>
      <button type="submit" disabled={busy} className={cn(BTN_PRIMARY, "min-w-[120px]")}>
        {busy ? busyLabel : label}
      </button>
    </div>
  );
}
