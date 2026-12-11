import { useSearchParams } from "react-router-dom";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import InstructorDashboard from "./InstructorDashboard";
import MyCourses from "./MyCourses";

const TABS = [
  ["learn", "Learning"],
  ["teach", "Teaching"],
] as const;

// ?tab=teach shows teaching, anything else is learning
export default function MyCoursesUnified() {
  const [params, setParams] = useSearchParams();
  const tab = params.get("tab") === "teach" ? "teach" : "learn";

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
    </Tabs>
  );
}
