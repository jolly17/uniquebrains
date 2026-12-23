import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { courseKeys } from "@/apis/courses";
import {
  createCourse,
  deleteCourse,
  getAllInstructorCourseIds,
  getCourseById,
  getInstructorCourses,
  getReviewsForCourses,
  getAllPublishedCourses,
  updateCourse,
} from "@/services/courseService";
import {
  confirmPayment,
  getCourseEnrollments,
  getEnrollmentStats,
  withdrawStudent,
} from "@/services/enrollmentService";
import { getProfileById } from "@/services/profileService";
import {
  createScheduledSessions,
  createSession,
  deleteSession,
  getCourseSessions,
  updateSession,
} from "@/services/sessionService";

// under the courses prefix so enrol, delete and friends refresh these too
const KEY = [...courseKeys.all, "teaching"] as const;
const sessionsKey = (courseId: string, userId?: string) =>
  [...KEY, "sessions", courseId, userId] as const;
const enrollmentsKey = (courseId: string, userId?: string) =>
  [...KEY, "enrollments", courseId, userId] as const;

export type TaughtCourse = {
  id: string;
  title: string;
  description?: string | null;
  enrollment_limit?: number | null;
  is_self_paced?: boolean;
  session_duration?: number | null;
  is_published?: boolean;
  status?: string | null;
  meeting_link?: string | null;
};
export type Session = {
  id: string;
  title?: string | null;
  session_date: string;
  duration_minutes?: number | null;
};
export type Enrollment = {
  status: string;
  enrolled_at: string;
  profiles?: {
    id: string;
    first_name?: string;
    last_name?: string;
    neurodiversity_profile?: string[] | null;
  } | null;
};
type Instructor = {
  first_name: string;
  last_name: string;
  role: string;
  avatar_url?: string | null;
  expertise?: string[] | null;
  bio?: string | null;
  professional_title?: string | null;
  is_verified_professional?: boolean;
  community_handle?: string | null;
  avatar_key?: string | null;
  identity_mode?: "avatar" | "public" | null;
  public_name?: string | null;
  public_photo_url?: string | null;
};

const byDate = (a: Session, b: Session) => +new Date(a.session_date) - +new Date(b.session_date);

async function loadDashboard(userId: string) {
  const [found, stats] = await Promise.all([
    getInstructorCourses(userId),
    getEnrollmentStats(userId),
  ]);
  const courses: TaughtCourse[] = found;

  // sessions already in the past, summed over every course
  const now = new Date();
  const [counts, reviews] = await Promise.all([
    Promise.all(
      courses.map(async (course) => {
        try {
          const sessions: Session[] = await getCourseSessions(course.id, userId);
          return sessions.filter((s) => new Date(s.session_date) < now).length;
        } catch (err) {
          console.error(`Error fetching sessions for course ${course.id}:`, err);
          return 0;
        }
      }),
    ),
    getReviewsForCourses(courses.map((c) => c.id)),
  ]);
  return { courses, stats, sessionsDone: counts.reduce((a, b) => a + b, 0), reviews };
}

export const useInstructorDashboard = (userId?: string) =>
  useQuery({
    queryKey: [...KEY, "dashboard", userId],
    queryFn: () => loadDashboard(userId!),
    enabled: !!userId,
  });

export function useDeleteTaughtCourse(userId?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (courseId: string) => deleteCourse(courseId, userId!),
    onSuccess: () => qc.invalidateQueries({ queryKey: courseKeys.all }),
    onError: (error) => {
      console.error("Error deleting course:", error);
      toast.error("Failed to delete course. Please try again.");
    },
  });
}

export function useCreateCourse() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { input: Parameters<typeof createCourse>[0]; user: { id: string } }) =>
      createCourse(v.input, v.user),
    onSuccess: () => qc.invalidateQueries({ queryKey: courseKeys.all }),
    onError: (error) => console.error("Error creating course:", error),
  });
}

// seeds the edit form, so never served from cache
export const useCourseForEdit = (courseId: string, enabled: boolean) =>
  useQuery({
    queryKey: [...courseKeys.detail(courseId), "edit"],
    queryFn: () => getCourseById(courseId),
    enabled: enabled && !!courseId,
    gcTime: 0,
  });

type CourseUpdates = Parameters<typeof updateCourse>[1];

// the edit page shows errors inline
export function useUpdateCourse(courseId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { updates: CourseUpdates; userId: string }) =>
      updateCourse(courseId, v.updates, v.userId),
    onSuccess: () => {
      toast.success("Course updated successfully");
      return qc.invalidateQueries({ queryKey: courseKeys.all });
    },
    onError: (error) => console.error("Error updating course:", error),
  });
}

export function useSaveCourseDetails(courseId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { updates: CourseUpdates; userId: string; scheduleChanged: boolean }) =>
      updateCourse(courseId, v.updates, v.userId),
    onSuccess: async (_, v) => {
      await qc.invalidateQueries({ queryKey: courseKeys.all });
      toast.success(
        v.scheduleChanged
          ? "Course details updated. All future sessions now match the new schedule."
          : "Course details updated",
      );
    },
    onError: (error) => {
      console.error("Error updating course details:", error);
      toast.error("Failed to update course details");
    },
  });
}

export const useCourseSessions = (courseId: string, userId?: string) =>
  useQuery({
    queryKey: sessionsKey(courseId, userId),
    queryFn: (): Promise<Session[]> => getCourseSessions(courseId, userId!),
    enabled: !!courseId && !!userId,
  });

// throws for anyone but the owner, pages lean on that as their guard
export const useCourseEnrollments = (courseId: string, userId?: string) =>
  useQuery({
    queryKey: enrollmentsKey(courseId, userId),
    queryFn: (): Promise<Enrollment[]> => getCourseEnrollments(courseId, userId!),
    enabled: !!courseId && !!userId,
  });

type ScheduledCourse = Parameters<typeof createScheduledSessions>[1];

// a brand new course gets its first sessions laid out, decided once when the page first has data
export function useSeedSessions(
  courseId: string,
  userId: string | undefined,
  course: ScheduledCourse | undefined,
  sessions: Session[] | undefined,
) {
  const qc = useQueryClient();
  const mutationKey = [...KEY, "seed", courseId];
  const seed = useMutation({
    mutationKey,
    mutationFn: () => createScheduledSessions(courseId, course!, userId!),
    onSuccess: (made: Session[]) => {
      qc.setQueryData(sessionsKey(courseId, userId), made.sort(byDate));
      return qc.invalidateQueries({ queryKey: courseKeys.all });
    },
    onError: (error) => console.error("Error creating sessions:", error),
  });
  const [needed, setNeeded] = useState<boolean>();

  if (needed === undefined && course && sessions) {
    setNeeded(
      !sessions.length &&
        !!(course.selected_days?.length && course.session_time && course.start_date),
    );
  }
  if (needed && sessions?.length) setNeeded(false);

  const { mutate } = seed;
  useEffect(() => {
    // another mount may already be on it
    if (needed && !qc.isMutating({ mutationKey: [...KEY, "seed", courseId] })) mutate();
  }, [needed, courseId, qc, mutate]);

  return {
    isPending: needed === undefined || (needed && !seed.isSuccess && !seed.isError),
    isError: seed.isError,
  };
}

// patches the list straight away, then refreshes everything behind it
function useSessionWrite<T, R>(
  courseId: string,
  userId: string | undefined,
  fn: (input: T) => Promise<R>,
  patch: (sessions: Session[], result: R, input: T) => Session[],
  onError: (error: Error) => void,
) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: (result, input) => {
      qc.setQueryData<Session[]>(sessionsKey(courseId, userId), (all) =>
        all ? patch(all, result, input) : all,
      );
      void qc.invalidateQueries({ queryKey: courseKeys.all });
    },
    onError,
  });
}

type SessionUpdates = { title: string; session_date: string; duration_minutes: number };

export const useUpdateSession = (courseId: string, userId?: string) =>
  useSessionWrite(
    courseId,
    userId,
    (v: { id: string; updates: SessionUpdates }) => updateSession(v.id, v.updates, userId!),
    (all, _, v) => all.map((s) => (s.id === v.id ? { ...s, ...v.updates } : s)),
    (error) => {
      console.error("Error updating session:", error);
      toast.error("Failed to update session");
    },
  );

export const useDeleteSession = (courseId: string, userId?: string) =>
  useSessionWrite(
    courseId,
    userId,
    (id: string) => deleteSession(id, userId!),
    (all, _, id) => all.filter((s) => s.id !== id),
    (error) => {
      console.error("Error deleting session:", error);
      toast.error("Failed to delete session");
    },
  );

export const useCreateSession = (courseId: string, userId?: string) =>
  useSessionWrite(
    courseId,
    userId,
    (input: Parameters<typeof createSession>[1]) => createSession(courseId, input, userId!),
    (all, made) => [...all, made as Session].sort(byDate),
    (error) => {
      console.error("Error creating session:", error);
      toast.error(error.message || "Failed to create session");
    },
  );

export function useRemoveStudent(courseId: string, userId?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { id: string; name: string; declined?: boolean }) =>
      withdrawStudent(courseId, v.id),
    onSuccess: (_, v) => {
      qc.setQueryData<Enrollment[]>(enrollmentsKey(courseId, userId), (all) =>
        all?.filter((e) => e.profiles?.id !== v.id),
      );
      toast.success(
        v.declined
          ? `${v.name}'s request was declined`
          : `${v.name} has been removed from the course`,
      );
      void qc.invalidateQueries({ queryKey: courseKeys.all });
    },
    onError: (error) => {
      console.error("Error removing student:", error);
      toast.error("Failed to remove student. Please try again.");
    },
  });
}

export function useConfirmPayment(courseId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { id: string; name: string }) => confirmPayment(courseId, v.id),
    onSuccess: (_, v) => {
      toast.success(`${v.name} is now enrolled`);
      return qc.invalidateQueries({ queryKey: courseKeys.all });
    },
    onError: (error) => {
      console.error("Error confirming payment:", error);
      toast.error("Failed to confirm payment. Please try again.");
      void qc.invalidateQueries({ queryKey: courseKeys.all });
    },
  });
}

async function loadInstructorProfile(instructorId: string) {
  // every member has a profile now, not only people who teach
  const [person, courses, allCourseIds] = await Promise.all([
    getProfileById(instructorId),
    getAllPublishedCourses(instructorId),
    getAllInstructorCourseIds(instructorId),
  ]);
  const reviews = allCourseIds.length ? await getReviewsForCourses(allCourseIds) : [];
  return { instructor: person as Instructor, courses, reviews };
}

export const useInstructorProfile = (instructorId: string) =>
  useQuery({
    queryKey: [...KEY, "profile", instructorId],
    queryFn: () => loadInstructorProfile(instructorId),
    enabled: !!instructorId,
  });
