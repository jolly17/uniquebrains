import { useRef } from "react";

import CourseCard, { type CourseSummary } from "@/components/CourseCard";
import { cn } from "@/lib/utils";

const ARROW =
  "absolute top-1/2 z-10 flex size-12 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border-2 border-[#e5e7eb] bg-white text-[2rem] text-(--text-primary) shadow-[0_4px_12px_rgba(0,0,0,0.1)] transition-all duration-200 hover:scale-110 hover:border-(--primary-color) hover:bg-(--primary-color) hover:text-white dark:border-[#374151] dark:bg-[#1f2937] dark:text-[#e5e7eb] max-tablet:hidden";

// sideways strip of course cards, arrows show once there are more than three
export default function CourseCarousel({ courses }: { courses: CourseSummary[] }) {
  const track = useRef<HTMLDivElement>(null);
  const scroll = (dir: -1 | 1) => track.current?.scrollBy({ left: dir * 350, behavior: "smooth" });
  const arrows = courses.length > 3;

  return (
    <div className="relative">
      {arrows && (
        <button
          type="button"
          onClick={() => scroll(-1)}
          aria-label="Scroll left"
          className={cn(ARROW, "-left-6")}
        >
          ‹
        </button>
      )}
      <div
        ref={track}
        className="flex [scrollbar-width:none] gap-6 overflow-x-auto scroll-smooth py-4 [&::-webkit-scrollbar]:hidden"
      >
        {courses.map((c) => (
          <div
            key={c.id}
            className="min-w-[320px] flex-[0_0_320px] max-tablet:min-w-[280px] max-tablet:flex-[0_0_280px]"
          >
            <CourseCard course={c} />
          </div>
        ))}
      </div>
      {arrows && (
        <button
          type="button"
          onClick={() => scroll(1)}
          aria-label="Scroll right"
          className={cn(ARROW, "-right-6")}
        >
          ›
        </button>
      )}
    </div>
  );
}
