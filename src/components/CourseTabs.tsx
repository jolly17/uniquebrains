import { cn } from "@/lib/utils";

// tab strip shared by the instructor and student course pages
export default function CourseTabs<K extends string>({
  tabs,
  active,
  onChange,
}: {
  tabs: readonly (readonly [K, string])[];
  active: K;
  onChange: (key: K) => void;
}) {
  return (
    <div className="mb-8 flex [scrollbar-width:none] flex-wrap gap-2 overflow-x-auto border-b-2 border-(--border-color) max-md:-mx-4 max-md:gap-0 max-md:px-4 [&::-webkit-scrollbar]:hidden">
      {tabs.map(([key, label]) => (
        <button
          key={key}
          type="button"
          onClick={() => onChange(key)}
          className={cn(
            "shrink-0 cursor-pointer border-b-3 border-transparent bg-transparent px-6 py-4 text-[1rem] font-medium whitespace-nowrap text-(--text-secondary) transition-all duration-200 hover:bg-[rgba(79,70,229,0.05)] hover:text-[#4f46e5] max-md:px-4 max-md:py-3 max-md:text-[0.875rem] dark:bg-[#1f2937] dark:text-[#9ca3af]",
            active === key &&
              "border-[#4f46e5] bg-[rgba(79,70,229,0.05)] text-[#4f46e5] dark:border-[#6366f1] dark:text-[#f9fafb]",
          )}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
