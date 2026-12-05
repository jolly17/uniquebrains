import { Link, useSearchParams } from "react-router-dom";

import { cn } from "@/lib/utils";
import InstructorDashboard from "./InstructorDashboard";
import MyCourses from "./MyCourses";

const TAB =
  "rounded-md px-4 py-2 text-[0.875rem] font-medium no-underline transition-colors duration-200";

// ?tab=teach shows teaching, anything else is learning
export default function MyCoursesUnified() {
  const [params] = useSearchParams();
  const teaching = params.get("tab") === "teach";

  return (
    <>
      <div className="mx-auto flex max-w-[1200px] gap-2 px-8 pt-8 max-md:px-4 max-md:pt-4">
        {(
          [
            ["learn", "Learning", !teaching],
            ["teach", "Teaching", teaching],
          ] as const
        ).map(([tab, label, active]) => (
          <Link
            key={tab}
            to={`/courses/my-courses?tab=${tab}`}
            aria-current={active ? "page" : undefined}
            className={cn(
              TAB,
              active
                ? "bg-(--primary-color) text-white"
                : "bg-[#f8f9fa] text-(--text-secondary) hover:text-(--text-primary) dark:bg-[#1f2937]",
            )}
          >
            {label}
          </Link>
        ))}
      </div>
      {teaching ? <InstructorDashboard /> : <MyCourses />}
    </>
  );
}
