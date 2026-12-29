import { Link } from "react-router-dom";

import { useCardsOf } from "@/apis/professional";
import VerifiedBadge from "@/components/VerifiedBadge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { TabsContent } from "@/components/ui/tabs";
import { Card } from "@/components/ui/card";
import { HEADING, TEXT_LINK } from "@/lib/styles";
import { cn } from "cn";

import { type Course } from "../types";
import { scheduleFacts } from "../utils";

export function AboutTab({ course }: { course: Course }) {
  const facts = scheduleFacts(course);
  const card = useCardsOf(course.instructorVerified ? course.instructor_id : "").data?.[0];
  const initials = (course.instructorName ?? "")
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2);

  return (
    <TabsContent value="about" className="flex flex-col gap-8">
      <div className="flex max-w-prose flex-col gap-3">
        <h2 className={HEADING}>About this course</h2>
        <p className="text-xl leading-relaxed whitespace-pre-line">{course.description}</p>
      </div>

      <Card variant="panel" asChild className="flex max-w-lg items-center gap-4 p-5">
        <Link to={`/instructor/${course.instructor_id}`} className="no-underline">
          <Avatar className="size-12 border-2 border-edge">
            <AvatarImage src={course.instructorAvatar ?? undefined} alt="" />
            <AvatarFallback className="bg-courses font-bold text-foreground">
              {initials}
            </AvatarFallback>
          </Avatar>
          <span className="flex flex-col">
            <span className="text-sm font-semibold text-muted-foreground">Instructor</span>
            <strong className="text-xl">{course.instructorName}</strong>
            {course.instructorVerified && <VerifiedBadge title={course.instructorTitle} />}
            {!!course.instructorExpertise?.length && (
              <span className="text-base text-muted-foreground">
                Specializes in: {course.instructorExpertise.join(", ")}
              </span>
            )}
          </span>
        </Link>
      </Card>
      {card && (
        <Link
          to={`/care/${card.milestone}/${card.id}`}
          className={cn(TEXT_LINK, "-mt-4 max-w-lg text-base")}
        >
          See their care listing: {card.name}
        </Link>
      )}

      <div className="flex flex-col gap-3">
        <h2 className="text-3xl font-bold tracking-tight">Course schedule</h2>
        {course.isSelfPaced ? (
          <p className="text-lg">Self-paced, learn at your own speed.</p>
        ) : (
          facts.length > 0 && (
            <Card
              variant="panel"
              asChild
              className="grid max-w-xl grid-cols-[auto_1fr] gap-x-9 gap-y-3 p-6 text-lg"
            >
              <dl>
                {facts.map(([k, v]) => (
                  <div key={k} className="contents">
                    <dt className="font-semibold text-muted-foreground">{k}</dt>
                    <dd className="font-bold">{v}</dd>
                  </div>
                ))}
              </dl>
            </Card>
          )
        )}
      </div>
    </TabsContent>
  );
}
