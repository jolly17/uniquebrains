import { format } from "date-fns";
import { useCallback, useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { toast } from "sonner";

import { confirm } from "@/components/confirm";
import InfoBanner from "@/components/InfoBanner";
import { Badge } from "@/components/ui/badge";
import { BTN_LIP, SHEET } from "@/lib/styles";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useAuth } from "@/context/AuthContext";
import { getCourseEnrollments, withdrawStudent } from "@/services/enrollmentService";

type Student = {
  id: string;
  first_name?: string;
  last_name?: string;
  neurodiversity_profile: string[];
  enrolledAt: string;
};
type Enrollment = {
  enrolled_at: string;
  profiles?: {
    id: string;
    first_name?: string;
    last_name?: string;
    neurodiversity_profile?: string[] | null;
  } | null;
};

const needLabel = (v: string) => (v ? v[0].toUpperCase() + v.slice(1) : v);

export default function CourseStudents({
  course,
}: {
  course?: { course_type?: string | null } | null;
}) {
  const { courseId = "" } = useParams();
  const { user } = useAuth();
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const group = course?.course_type === "group";

  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError("");
    try {
      const rows: Enrollment[] = await getCourseEnrollments(courseId, user.id);
      setStudents(
        rows.flatMap((e) =>
          e.profiles?.id
            ? [
                {
                  ...e.profiles,
                  neurodiversity_profile: e.profiles.neurodiversity_profile || [],
                  enrolledAt: e.enrolled_at,
                },
              ]
            : [],
        ),
      );
    } catch (err) {
      console.error("Error fetching enrolled students:", err);
      setError("Failed to load enrolled students");
    } finally {
      setLoading(false);
    }
  }, [courseId, user]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (courseId) load();
  }, [courseId, load]);

  const remove = async (s: Student) => {
    const name = `${s.first_name} ${s.last_name}`;
    const ok = await confirm({
      title: `Are you sure you want to remove ${name} from this course?`,
      description: "This action cannot be undone.",
      confirmLabel: "Remove",
      destructive: true,
    });
    if (!ok) return;
    try {
      await withdrawStudent(courseId, s.id);
      setStudents((all) => all.filter((x) => x.id !== s.id));
      toast.success(`${name} has been removed from the course.`);
    } catch (err) {
      console.error("Error removing student:", err);
      toast.error("Failed to remove student. Please try again.");
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col gap-3">
        <p className="sr-only" role="status">
          Loading students...
        </p>
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-start gap-4">
        <p className="text-lg text-(--danger)">{error}</p>
        <Button className={cn(BTN_LIP.default, BTN_LIP.lg)} onClick={load}>
          Try Again
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <h2>{group ? "Enrolled Students" : "Individual Students"}</h2>
      <InfoBanner>
        {group
          ? "All students attend the same group sessions together"
          : "Each student has their own schedule and individual sessions"}
      </InfoBanner>

      {students.length > 0 ? (
        <div className={cn(SHEET, "overflow-hidden")}>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Student</TableHead>
                <TableHead>Learning profile</TableHead>
                <TableHead>Enrolled</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {students.map((s) => (
                <TableRow key={s.id}>
                  <TableCell className="font-extrabold text-(--ink)">
                    {s.first_name} {s.last_name}
                  </TableCell>
                  <TableCell className="whitespace-normal">
                    <div className="flex flex-wrap gap-2">
                      {s.neurodiversity_profile.map((need) => (
                        <Badge key={need} variant="outline">
                          {needLabel(need)}
                        </Badge>
                      ))}
                    </div>
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    {format(new Date(s.enrolledAt), "MMM d, yyyy")}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="outline"
                      size="sm"
                      className={cn(BTN_LIP.outline, BTN_LIP.sm)}
                      onClick={() => remove(s)}
                    >
                      Remove from Course
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      ) : (
        <Empty>
          <EmptyHeader>
            <EmptyTitle>No students enrolled yet</EmptyTitle>
            <EmptyDescription>Share your course link to get students!</EmptyDescription>
          </EmptyHeader>
        </Empty>
      )}
    </div>
  );
}
