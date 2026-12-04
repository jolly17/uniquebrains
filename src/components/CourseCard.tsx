import { Link } from "react-router-dom";

import StarRating from "@/components/StarRating";
import { generateCourseImage, getCategoryIcon } from "@/utils/courseImageGenerator";

export type CourseSummary = {
  id: string;
  title: string;
  description: string;
  category: string;
  age_group?: string | null;
  price: number;
  enrollmentLimit?: number | null;
  currentEnrollment?: number;
  instructorName?: string;
  averageRating?: number;
  totalRatings?: number;
};

const BOTTOM_BADGE =
  "absolute right-3 bottom-3 left-3 z-2 rounded-lg px-4 py-2 text-center text-[0.875rem] font-bold text-white shadow-[0_2px_8px_rgba(0,0,0,0.3)]";

export default function CourseCard({ course }: { course: CourseSummary }) {
  const limit = course.enrollmentLimit;
  const enrolled = course.currentEnrollment ?? 0;
  const isFull = !!limit && enrolled >= limit;
  const spotsLeft = limit ? limit - enrolled : null;
  const image = generateCourseImage(course.category);

  return (
    <Link
      to={`/courses/${course.id}`}
      className="flex flex-col overflow-hidden rounded-(--radius-xl) border-2 border-transparent bg-(--background-light) shadow-(--shadow-card) transition-all duration-300 hover:-translate-y-1.5 hover:border-(--color-indigo) hover:shadow-(--shadow-card-hover) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--color-indigo) max-md:p-4 dark:border-[#374151] dark:bg-[#1f2937] dark:hover:border-[#6366f1]"
    >
      <div className="relative h-40 w-full overflow-hidden bg-[#e5e7eb]">
        <div
          className="relative flex size-full items-center justify-center text-white"
          style={image.style}
        >
          <div className="animate-float text-[6rem] opacity-95 drop-shadow-[0_4px_8px_rgba(0,0,0,0.2)]">
            {getCategoryIcon(course.category)}
          </div>
        </div>
        {course.price === 0 && (
          <span className="absolute top-3 right-3 z-2 rounded-3xl bg-(--secondary-color) px-3.5 py-1.5 text-[0.8125rem] font-semibold text-white shadow-[0_2px_4px_rgba(0,0,0,0.2)]">
            Free
          </span>
        )}
        {isFull && (
          <span className={`${BOTTOM_BADGE} bg-(--danger-color) uppercase`}>Class Full</span>
        )}
        {!isFull && spotsLeft !== null && spotsLeft <= 3 && spotsLeft > 0 && (
          <span className={`${BOTTOM_BADGE} bg-[#f59e0b]`}>{spotsLeft} spots left</span>
        )}
      </div>

      <div className="flex flex-col gap-1 p-3.5">
        <div className="flex flex-wrap items-center gap-2">
          <div className="text-[0.875rem] font-semibold text-(--primary-color) uppercase">
            {course.category}
          </div>
          {course.age_group && (
            <div className="inline-block rounded-sm bg-[#f3f4f6] px-2 py-1 text-[0.75rem] font-medium whitespace-nowrap text-[#6b7280] max-md:px-[0.4rem] max-md:py-[0.2rem] max-md:text-[0.7rem] max-xs:px-[0.35rem] max-xs:py-[0.15rem] max-xs:text-[0.65rem]">
              {course.age_group}
            </div>
          )}
        </div>
        <h3 className="text-[1.125rem] leading-[1.4] font-semibold text-(--text-secondary)">
          {course.title}
        </h3>
        <p className="line-clamp-2 text-[0.875rem] leading-[1.4] text-(--text-secondary)">
          {course.description}
        </p>
        <div className="mt-2 text-[16px] leading-[1.6] text-(--text-secondary)">
          <span>By {course.instructorName}</span>
        </div>
        <div className="mt-2 flex items-center justify-between border-t border-(--border-color) pt-2">
          <div className="flex items-center gap-2">
            <StarRating rating={course.averageRating ?? 0} />
            <span className="text-[0.875rem] text-(--text-secondary)">({course.totalRatings})</span>
          </div>
          <div className="text-[1.25rem] font-bold text-(--primary-color)">
            {course.price === 0 ? "Free" : `$${course.price}`}
          </div>
        </div>
      </div>
    </Link>
  );
}
