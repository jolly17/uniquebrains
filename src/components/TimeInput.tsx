import { cn } from "@/lib/utils";

type Props = {
  value: string;
  name: string;
  onChange: (e: { target: { name: string; value: string } }) => void;
  required?: boolean;
  // the edit page's form css gave the two selects their own box
  boxed?: boolean;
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

export default function TimeInput({ value, name, onChange, required, boxed }: Props) {
  const { hour, minute, period } = split(value);

  const set = (next: Partial<ReturnType<typeof split>>) => {
    const t = { hour, minute, period, ...next };
    const h = (parseInt(t.hour, 10) % 12) + (t.period === "PM" ? 12 : 0);
    onChange({ target: { name, value: `${String(h).padStart(2, "0")}:${t.minute}` } });
  };

  const select = cn(
    "cursor-pointer border-none bg-transparent p-1 text-[1rem] font-[inherit] outline-none max-md:text-[0.9rem]",
    boxed && "rounded-lg border border-solid border-[#e5e7eb] bg-white px-4 py-3",
  );
  const periodBtn = (p: string) =>
    cn(
      "cursor-pointer rounded-sm border border-[#e5e7eb] bg-white px-3 py-1.5 text-[0.875rem] font-semibold text-(--text-secondary) transition-all duration-200 hover:bg-[#f9fafb] dark:bg-[#374151] dark:text-[#e5e7eb] max-md:px-2 max-md:py-1 max-md:text-[0.8rem]",
      period === p &&
        "border-(--primary-color) bg-(--primary-color) text-white hover:bg-(--primary-color) dark:bg-[#4f46e5] dark:text-white",
    );

  return (
    <div className="flex items-center gap-2 rounded-md border border-[#e5e7eb] bg-white p-2 transition-[border-color] duration-200 focus-within:border-(--primary-color) focus-within:shadow-[0_0_0_3px_rgba(79,70,229,0.1)] max-md:p-1.5 dark:border-[#374151] dark:bg-[#1f2937]">
      <select
        value={hour}
        onChange={(e) => set({ hour: e.target.value })}
        required={required}
        className={cn(select, "w-[50px]")}
      >
        {HOURS.map((h) => (
          <option key={h} value={h}>
            {h}
          </option>
        ))}
      </select>
      <span className="text-[1.25rem] font-semibold text-(--text-secondary)">:</span>
      <select
        value={minute}
        onChange={(e) => set({ minute: e.target.value })}
        required={required}
        className={cn(select, "w-[55px]")}
      >
        {MINUTES.map((m) => (
          <option key={m} value={m}>
            {m}
          </option>
        ))}
      </select>
      <div className="ml-2 flex gap-1 border-l border-[#e5e7eb] pl-3">
        {["AM", "PM"].map((p) => (
          <button key={p} type="button" onClick={() => set({ period: p })} className={periodBtn(p)}>
            {p}
          </button>
        ))}
      </div>
    </div>
  );
}
