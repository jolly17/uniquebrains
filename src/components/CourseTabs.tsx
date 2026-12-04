import { cn } from "@/lib/utils";

// tab strip shared by the instructor and student course pages
export default function CourseTabs<K extends string>({
  tabs,
  active,
  onChange,
  badges = {},
}: {
  tabs: readonly (readonly [K, string])[];
  active: K;
  onChange: (key: K) => void;
  badges?: Partial<Record<K, number>>;
}) {
  return (
    <div className="mb-8 flex [scrollbar-width:none] flex-wrap gap-2 overflow-x-auto border-b-2 border-(--border-color) max-md:-mx-4 max-md:gap-0 max-md:px-4 [&::-webkit-scrollbar]:hidden">
      {tabs.map(([key, label]) => {
        const count = badges[key] ?? 0;
        return (
          <button
            key={key}
            type="button"
            onClick={() => onChange(key)}
            className={cn(
              "relative shrink-0 cursor-pointer border-b-3 border-transparent bg-transparent px-6 py-4 text-[1rem] font-medium whitespace-nowrap text-(--text-secondary) transition-all duration-200 hover:bg-[rgba(79,70,229,0.05)] hover:text-[#4f46e5] max-md:px-4 max-md:py-3 max-md:text-[0.875rem] dark:bg-[#1f2937] dark:text-[#9ca3af]",
              active === key &&
                "border-[#4f46e5] bg-[rgba(79,70,229,0.05)] text-[#4f46e5] dark:border-[#6366f1] dark:text-[#f9fafb]",
            )}
          >
            {label}
            {count > 0 && (
              <span className="absolute top-2 right-2 min-w-5 rounded-xl bg-[#dc2626] px-1.5 py-0.5 text-center text-[0.75rem] leading-[1.2] font-semibold text-white max-md:top-1 max-md:right-1 max-md:px-1 max-md:text-[0.625rem]">
                {count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
