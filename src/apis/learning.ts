import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { courseKeys } from "@/apis/courses";
import { getCourseById } from "@/services/courseService";
import { getStudentEnrollments, withdrawStudent } from "@/services/enrollmentService";
import { getCourseSessions } from "@/services/sessionService";

// keyed under courses so enrolling or withdrawing anywhere refreshes these too

export const useMyCourses = (studentId: string | undefined, asChild: boolean) =>
  useQuery({
    queryKey: [...courseKeys.all, "mine", { studentId, asChild }],
    queryFn: async () => {
      const enrollments: {
        course_id: string;
        status: string;
        enrolled_at: string;
        progress?: number | null;
      }[] = await getStudentEnrollments(studentId!);
      const courses = await Promise.all(enrollments.map((e) => getCourseById(e.course_id)));
      return { enrollments, courses };
    },
    enabled: !!studentId,
    staleTime: 0,
  });

export function useLeaveCourse(studentId?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (courseId: string) => withdrawStudent(courseId, studentId ?? ""),
    onSuccess: () => qc.invalidateQueries({ queryKey: courseKeys.all }),
    onError: (error) => {
      console.error("Error unenrolling:", error);
      toast.error("Failed to unenroll. Please try again.");
    },
  });
}

export const useCourseSessions = (courseId: string, userId?: string) =>
  useQuery({
    queryKey: [...courseKeys.all, "sessions", { courseId, userId }],
    queryFn: () => getCourseSessions(courseId, userId!),
    enabled: !!courseId && !!userId,
    staleTime: 0,
  });
