import { type ReactNode } from "react";
import { Link } from "react-router-dom";

import StudentChat from "@/components/chat/StudentChat";
import { SessionList } from "@/components/SessionList";
import { TabsContent } from "@/components/ui/tabs";
import { HEADING, TEXT_LINK } from "@/lib/styles";

import { GATED } from "../constants";
import { type Course } from "../types";
import { Gate } from "./gate";

export function GatedTabs({
  course,
  courseId,
  enrolled,
  pending,
  isInstructor,
  enrollButton,
}: {
  course: Course;
  courseId: string;
  enrolled: boolean;
  pending: boolean;
  isInstructor: boolean;
  enrollButton: ReactNode;
}) {
  return (
    <>
      {GATED.map(([key, title, text]) => (
        <TabsContent key={key} value={key} className="flex flex-col gap-5">
          {/* the chat brings its own heading */}
          {!(enrolled && key === "chat") && <h2 className={HEADING}>{title}</h2>}
          {isInstructor ? (
            <Gate
              title={`Manage ${title.toLowerCase()}`}
              text="Add and edit these from your course manager."
              action={
                <Link to={`/teach/course/${courseId}/manage`} className={TEXT_LINK}>
                  Open course manager
                </Link>
              }
            />
          ) : enrolled && key === "sessions" ? (
            <SessionList
              sessions={course.sessions ?? []}
              courseTitle={course.title}
              joinLink={course.meeting_link}
            />
          ) : enrolled && key === "chat" ? (
            <StudentChat courseId={courseId} course={course} />
          ) : enrolled ? (
            <Gate
              title={`Your ${title.toLowerCase()}`}
              text="Everything for enrolled students lives in your course view."
              action={
                <Link to={`/learn/course/${courseId}/view?tab=${key}`} className={TEXT_LINK}>
                  Open {title.toLowerCase()}
                </Link>
              }
            />
          ) : pending ? (
            <Gate
              title="Payment pending"
              text="This opens once the instructor confirms your payment."
              action={null}
            />
          ) : (
            <Gate title={`${title} is for enrolled students`} text={text} action={enrollButton} />
          )}
        </TabsContent>
      ))}
    </>
  );
}
