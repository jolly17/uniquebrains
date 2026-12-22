import { useSearchParams } from "react-router-dom";

import { useMyCareListings, useMyCareRequests } from "@/apis/professional";
import { useInstructorDashboard } from "@/apis/teaching";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/context/AuthContext";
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
  const { user } = useAuth();
  const { data } = useInstructorDashboard(user?.id);
  const { data: listings } = useMyCareListings(user?.id);
  const { data: requests } = useMyCareRequests(user?.id);
  const hasOpenRequest = (requests ?? []).some((r) => r.status === "pending");
  const showTeach =
    (data?.courses?.length ?? 0) > 0 ||
    (listings?.length ?? 0) > 0 ||
    hasOpenRequest ||
    params.get("tab") === "teach";
  const tabs = TABS.filter(([value]) => value !== "teach" || showTeach);
  const tab = tabs.find(([value]) => value === params.get("tab"))?.[0] ?? "learn";

  return (
    <Tabs value={tab} onValueChange={(next) => setParams({ tab: next })} className="gap-0">
      <div className="mx-auto w-full max-w-page px-4 pt-6 sm:px-6 md:px-12 md:pt-8">
        <TabsList className="h-auto w-full sm:w-fit">
          {tabs.map(([value, label]) => (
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
      {showTeach && (
        <TabsContent value="teach">
          <InstructorDashboard />
        </TabsContent>
      )}
      <TabsContent value="saved">
        <SavedItems />
      </TabsContent>
    </Tabs>
  );
}
