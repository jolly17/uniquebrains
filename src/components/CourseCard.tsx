import { createElement } from "react";
import { Link } from "react-router-dom";

import StarRating from "@/components/StarRating";
import { PRESS } from "@/lib/styles";
import { cn } from "@/lib/utils";
import {
  generateCourseImage,
  getCategoryName,
  getCategoryPictogram,
} from "@/utils/courseImageGenerator";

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

const PILL = "rounded-full px-3 py-1 text-sm font-bold text-(--ink)";

export default function CourseCard({ course }: { course: CourseSummary }) {
  const limit = course.enrollmentLimit;
  const enrolled = course.currentEnrollment ?? 0;
  const isFull = !!limit && enrolled >= limit;
  const spotsLeft = limit ? limit - enrolled : null;
  const image = generateCourseImage(course.category);

  return (
    <Link
      to={`/courses/${course.id}`}
      className={cn(PRESS, "group flex h-full flex-col overflow-hidden")}
    >
      <div
        className="relative flex aspect-[16/10] w-full shrink-0 flex-col items-center justify-center gap-2 border-b-[1.5px] border-(--line)"
        style={image.style}
      >
        {createElement(getCategoryPictogram(course.category), {
          "aria-hidden": true,
          weight: "duotone",
          size: 80,
          className: "text-(--ink)",
        })}
        <span className="text-[0.9375rem] font-bold text-(--ink)">
          {getCategoryName(course.category)}
        </span>
        {isFull && (
          <span className={cn(PILL, "absolute top-3 right-3 bg-(--color-danger-light)")}>
            Class Full
          </span>
        )}
        {!isFull && spotsLeft !== null && spotsLeft <= 3 && spotsLeft > 0 && (
          <span className={cn(PILL, "absolute top-3 right-3 bg-(--sun-tint)")}>
            {spotsLeft} {spotsLeft === 1 ? "spot" : "spots"} left
          </span>
        )}
      </div>

      <div className="flex grow flex-col gap-2 p-5">
        <h3 className="line-clamp-2 min-h-[2lh] text-xl leading-snug text-(--ink)">
          {course.title}
        </h3>
        <p className="m-0 line-clamp-2 text-[0.9375rem] leading-snug text-(--muted-ink)">
          {course.description}
        </p>
        <div className="mt-auto flex flex-col gap-1 pt-2 text-[0.9375rem] text-(--muted-ink)">
          <div className="flex items-center justify-between gap-3">
            <span className="truncate font-semibold text-(--ink)">By {course.instructorName}</span>
            {course.age_group && <span className="shrink-0 font-semibold">{course.age_group}</span>}
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-1.5">
              <StarRating rating={course.averageRating ?? 0} size="small" />(
              {course.totalRatings ?? 0})
            </span>
            <span className="text-lg font-extrabold text-(--ink)">
              {course.price === 0 ? "Free" : `$${course.price}`}
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}
