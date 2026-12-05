import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

// tab strip shared by the instructor and student course pages, content stays with the page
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
    <Tabs value={active} onValueChange={(v) => onChange(v as K)} className="mb-8">
      <TabsList
        variant="line"
        className="h-auto w-full [scrollbar-width:none] justify-start overflow-x-auto border-b-[1.5px] border-(--line) pb-0 [&::-webkit-scrollbar]:hidden"
      >
        {tabs.map(([key, label]) => {
          const count = badges[key] ?? 0;
          return (
            <TabsTrigger
              key={key}
              value={key}
              className="h-auto flex-none rounded-none px-4 py-3 text-base font-bold after:bottom-0 after:h-[3px] after:bg-(--sec) data-[state=active]:text-(--sec)"
            >
              {label}
              {count > 0 && (
                <span className="min-w-5 rounded-full bg-(--danger) px-1.5 text-center text-sm font-bold text-white">
                  {count}
                </span>
              )}
            </TabsTrigger>
          );
        })}
      </TabsList>
    </Tabs>
  );
}
