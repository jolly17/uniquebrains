import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { supabase } from "@/lib/supabase";
import { SHOWN_NAME } from "@/services/shared";
import { deleteCourse, getAllPublishedCourses, getCourseById } from "@/services/courseService";
import { checkEnrollment, enrollStudent, withdrawStudent } from "@/services/enrollmentService";
import { isWaiting, setWaiting } from "@/services/waitlistService";

export type Review = {
  id: string;
  student_id: string;
  rating: number;
  comment: string;
  created_at: string;
  profiles: {
    first_name: string | null;
    last_name: string | null;
    avatar_url: string | null;
  } | null;
};

export const courseKeys = {
  all: ["courses"] as const,
  list: (instructorId?: string) => ["courses", "list", instructorId ?? "all"] as const,
  detail: (id: string) => ["courses", "detail", id] as const,
  enrollment: (id: string, studentId?: string) => ["courses", "enrollment", id, studentId] as const,
  reviews: (id: string) => ["courses", "reviews", id] as const,
};

export const usePublishedCourses = (instructorId?: string, enabled = true) =>
  useQuery({
    queryKey: courseKeys.list(instructorId),
    queryFn: () => getAllPublishedCourses(instructorId),
    enabled,
  });

export const useCourse = (courseId: string) =>
  useQuery({
    queryKey: courseKeys.detail(courseId),
    queryFn: () => getCourseById(courseId),
    enabled: !!courseId,
  });

export const useEnrollment = (courseId: string, studentId?: string) =>
  useQuery({
    queryKey: courseKeys.enrollment(courseId, studentId),
    queryFn: (): Promise<{ status: string; enrolled_at: string } | null> =>
      checkEnrollment(courseId, studentId ?? ""),
    enabled: !!courseId && !!studentId,
  });

// enrol and withdraw change the enrolment flag and the seat count on the course
export function useEnroll(courseId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (studentId: string) => enrollStudent(courseId, studentId),
    onSuccess: () => qc.invalidateQueries({ queryKey: courseKeys.all }),
  });
}

export function useWithdraw(courseId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (studentId: string) => withdrawStudent(courseId, studentId),
    onSuccess: () => qc.invalidateQueries({ queryKey: courseKeys.all }),
  });
}

export function useWaitlist(courseId: string, userId?: string) {
  const qc = useQueryClient();
  const queryKey = ["courses", "waitlist", courseId, userId];
  const { data: waiting = false, isPending } = useQuery({
    queryKey,
    queryFn: () => isWaiting(courseId, userId!),
    enabled: !!userId,
  });
  const toggle = useMutation({
    mutationFn: (next: boolean) => setWaiting(courseId, userId!, next),
    onSuccess: (_, next) => qc.setQueryData(queryKey, next),
  });
  return { waiting, loading: !!userId && isPending, toggle };
}

export function useDeleteCourse(courseId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (instructorId: string) => deleteCourse(courseId, instructorId),
    onSuccess: () => qc.invalidateQueries({ queryKey: courseKeys.all }),
  });
}

export const useCourseReviews = (courseId: string) =>
  useQuery({
    queryKey: courseKeys.reviews(courseId),
    queryFn: async () => {
      const { data, error } = await supabase
        .from("reviews")
        .select(
          `*, profiles:student_id (id, ${SHOWN_NAME}, is_verified_professional, community_handle, avatar_key, identity_mode, public_name, public_photo_url)`,
        )
        .eq("course_id", courseId)
        .eq("is_published", true)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as unknown as Review[];
    },
  });

// updates the review when there is one, inserts otherwise
export function useSaveReview(courseId: string, existingId?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (v: { studentId: string; rating: number; comment: string }) => {
      const { error } = existingId
        ? await supabase
            .from("reviews")
            .update({ rating: v.rating, comment: v.comment, updated_at: new Date().toISOString() })
            .eq("id", existingId)
        : await supabase.from("reviews").insert([
            {
              course_id: courseId,
              student_id: v.studentId,
              rating: v.rating,
              comment: v.comment,
              is_published: true,
            },
          ]);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: courseKeys.all }),
  });
}
