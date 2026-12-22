import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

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
    <Tabs value={active} onValueChange={(v) => onChange(v as K)} className="mb-8">
      <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        <TabsList variant="line" className="h-auto w-max gap-2 border-b border-border">
          {tabs.map(([key, label]) => (
            <TabsTrigger
              key={key}
              value={key}
              className="h-10 flex-none px-4 text-base pointer-coarse:min-h-11"
            >
              {label}
            </TabsTrigger>
          ))}
        </TabsList>
      </div>
    </Tabs>
  );
}
