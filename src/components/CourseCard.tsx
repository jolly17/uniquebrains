import VerifiedBadge from "@/components/VerifiedBadge";
import { Star } from "lucide-react";
import { Link } from "react-router-dom";

import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { formatPrice } from "@/lib/pricing";
import { cn } from "cn";
import {
  getCategoryHeaderClass,
  getCategoryIcon,
  getCategoryLabel,
} from "@/utils/courseImageGenerator";

export type CourseSummary = {
  id: string;
  title: string;
  description: string;
  category: string;
  age_group?: string | null;
  price: number;
  currency?: string | null;
  enrollmentLimit?: number | null;
  currentEnrollment?: number;
  instructorName?: string;
  instructorVerified?: boolean;
  instructorTitle?: string | null;
  averageRating?: number;
  totalRatings?: number;
};

export default function CourseCard({
  course,
  className,
}: {
  course: CourseSummary;
  className?: string;
}) {
  const limit = course.enrollmentLimit;
  const spotsLeft = limit ? limit - (course.currentEnrollment ?? 0) : null;
  const isFull = spotsLeft !== null && spotsLeft <= 0;
  const almostFull = spotsLeft !== null && spotsLeft > 0 && spotsLeft <= 3;

  return (
    <Card
      variant="panel"
      interactive
      asChild
      className={cn(
        "flex h-full flex-col overflow-hidden border border-border/80 shadow-[0_2px_12px_rgb(0_0_0/0.05)] hover:translate-x-0 hover:-translate-y-0.5 hover:shadow-[0_12px_28px_rgb(0_0_0/0.09)] active:translate-x-0 active:translate-y-[2px] active:shadow-none calm:shadow-none calm:hover:shadow-none focus-mode:shadow-none focus-mode:hover:shadow-none motion-reduce:hover:shadow-[0_2px_12px_rgb(0_0_0/0.05)]",
        className,
      )}
    >
      <Link to={`/courses/${course.id}`} className="no-underline">
        <div
          className={cn(
            "relative grid h-32 place-items-center border-b-2 border-edge",
            getCategoryHeaderClass(course.category),
          )}
        >
          <div className="grid size-16 place-items-center rounded-2xl border border-border/70 bg-card text-4xl shadow-sm calm:shadow-none focus-mode:shadow-none">
            <span aria-hidden>{getCategoryIcon(course.category)}</span>
          </div>
          {(isFull || almostFull) && (
            <Badge className="absolute top-3 right-3 border-2 border-edge bg-card px-3 py-1 text-sm font-bold text-foreground">
              {isFull ? "Class full" : `${spotsLeft} spots left`}
            </Badge>
          )}
        </div>

        <div className="flex flex-1 flex-col gap-2 p-5">
          <div className="flex flex-wrap items-center gap-2 text-sm font-bold">
            <Badge variant="secondary" className="bg-muted px-3 py-0.5 text-sm text-foreground">
              {getCategoryLabel(course.category)}
            </Badge>
            {course.age_group && <span className="text-muted-foreground">{course.age_group}</span>}
          </div>
          <h3 className="text-xl leading-tight font-bold">{course.title}</h3>
          <p className="line-clamp-3 text-base leading-snug text-muted-foreground">
            {course.description}
          </p>
          <p className="flex flex-wrap items-center gap-2 text-base">
            By {course.instructorName}
            {course.instructorVerified && <VerifiedBadge title={course.instructorTitle} />}
          </p>
          <div className="mt-auto flex items-center justify-between pt-2 text-base font-bold">
            <span className="flex items-center gap-1.5">
              <Star aria-hidden className="size-4 fill-current" />
              {(course.averageRating ?? 0).toFixed(1)}
              <span className="font-normal text-muted-foreground">
                ({course.totalRatings ?? 0})
              </span>
            </span>
            <span>{formatPrice(course.price, course.currency)}</span>
          </div>
        </div>
      </Link>
    </Card>
  );
}
