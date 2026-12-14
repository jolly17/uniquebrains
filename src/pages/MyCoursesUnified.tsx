import { useSearchParams } from "react-router-dom";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import InstructorDashboard from "./InstructorDashboard";
import MyCourses from "./MyCourses";
import SavedItems from "./SavedItems";

const TABS = [
  ["learn", "Learning"],
  ["teach", "Teaching"],
  ["saved", "Saved"],
] as const;

// ?tab=teach or saved, anything else is learning
export default function MyCoursesUnified() {
  const [params, setParams] = useSearchParams();
  const tab = TABS.find(([value]) => value === params.get("tab"))?.[0] ?? "learn";

  return (
    <Tabs value={tab} onValueChange={(next) => setParams({ tab: next })} className="gap-0">
      <div className="mx-auto w-full max-w-page px-4 pt-6 sm:px-6 md:px-12 md:pt-8">
        <TabsList className="h-auto w-full sm:w-fit">
          {TABS.map(([value, label]) => (
            <TabsTrigger
              key={value}
              value={value}
              className="h-10 flex-1 px-6 text-base sm:flex-none"
            >
              {label}
            </TabsTrigger>
          ))}
        </TabsList>
      </div>
      <TabsContent value="learn">
        <MyCourses />
      </TabsContent>
      <TabsContent value="teach">
        <InstructorDashboard />
      </TabsContent>
      <TabsContent value="saved">
        <SavedItems />
      </TabsContent>
    </Tabs>
  );
}
