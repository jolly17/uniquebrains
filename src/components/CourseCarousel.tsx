import { useRef } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

import CourseCard, { type CourseSummary } from "@/components/CourseCard";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const ARROW = "absolute top-1/2 z-10 -translate-y-1/2 max-tablet:hidden";

// sideways strip of course cards, arrows show once there are more than three
export default function CourseCarousel({ courses }: { courses: CourseSummary[] }) {
  const track = useRef<HTMLDivElement>(null);
  const scroll = (dir: -1 | 1) => track.current?.scrollBy({ left: dir * 350, behavior: "smooth" });
  const arrows = courses.length > 3;

  return (
    <div className="relative">
      {arrows && (
        <Button
          type="button"
          onClick={() => scroll(-1)}
          aria-label="Scroll left"
          variant="outline"
          size="icon"
          className={cn(ARROW, "-left-6")}
        >
          <ChevronLeft />
        </Button>
      )}
      <div
        ref={track}
        className="-mx-4 flex [scrollbar-width:none] snap-x gap-4 overflow-x-auto scroll-smooth px-4 py-4 sm:mx-0 sm:gap-6 sm:px-0 [&::-webkit-scrollbar]:hidden"
      >
        {courses.map((c) => (
          <div
            key={c.id}
            className="w-72 shrink-0 sm:w-80"
          >
            <CourseCard course={c} />
          </div>
        ))}
      </div>
      {arrows && (
        <Button
          type="button"
          onClick={() => scroll(1)}
          aria-label="Scroll right"
          variant="outline"
          size="icon"
          className={cn(ARROW, "-right-6")}
        >
          <ChevronRight />
        </Button>
      )}
    </div>
  );
}
