import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import {
  deleteCourse,
  deleteSession,
  fetchAllCourses,
  fetchAllInstructors,
  fetchAllSessions,
  fetchAllStudents,
  fetchCourseEnrollments,
  fetchDashboardStats,
  fetchRecentActivities,
  sendBulkEmailToStudents,
  suspendInstructor,
  updateCourse,
  updateCourseOrder,
  updateEnrollmentStatus,
  updateInstructor,
  updateSession,
  updateStudent,
} from "@/services/adminService";
import { deleteTopic, fetchAdminTopics, updateTopic } from "@/services/adminTopicService";
import {
  fetchActiveStudents,
  fetchCareResourcesOverTime,
  fetchCommunityAnswers,
  fetchCommunityQuestions,
  fetchCoursesCreated,
  fetchEnrollmentsOverTime,
  fetchUserSignups,
} from "@/services/analyticsService";
import { bulkUploadResources } from "@/services/bulkUploadService";
import {
  approveClaim,
  getAdminCredentials,
  getCardEdits,
  getClaims,
  getDisputes,
  rejectClaim,
  resolveDispute,
  reverifyClaim,
  revokeClaim,
} from "@/services/professionalService";
import { getReports, setReportStatus } from "@/services/reportService";
import { trackEvent } from "@/utils/analytics";

const KEY = "admin";

// admin lists refetch on every visit
function useAdminRead<T>(name: string, fn: () => Promise<T>) {
  return useQuery({ queryKey: [KEY, name], queryFn: fn, staleTime: 0 });
}

// `also` are the public caches a write makes stale
function useAdminWrite<T, R>(fn: (input: T) => Promise<R>, ...also: string[]) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () =>
      Promise.all([KEY, ...also].map((k) => qc.invalidateQueries({ queryKey: [k] }))),
  });
}

// success/error banners for an admin page, including a dismissable load error
export function useAdminBanner(loadError: unknown, loadMessage: string) {
  const [actionError, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [hidden, setHidden] = useState<unknown>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  return {
    error: actionError || (loadError && loadError !== hidden ? loadMessage : ""),
    success,
    setError,
    setSuccess,
    flash: (msg: string) => {
      if (timerRef.current) clearTimeout(timerRef.current);
      setSuccess(msg);
      setError("");
      timerRef.current = setTimeout(() => setSuccess(""), 3000);
    },
    dismiss: () => {
      setError("");
      setHidden(loadError);
    },
  };
}

type Update = { id: string; updates: Record<string, unknown> };

export const useDashboardStats = () => useAdminRead("stats", fetchDashboardStats);

export const useRecentActivities = () =>
  useQuery({
    queryKey: [KEY, "activities"],
    queryFn: fetchRecentActivities,
    staleTime: 0,
    refetchInterval: 30_000,
  });

export const useAdminCourses = () => useAdminRead("courses", fetchAllCourses);

export const useUpdateAdminCourse = () =>
  useAdminWrite(({ id, updates }: Update) => updateCourse(id, updates), "courses");

export const useDeleteAdminCourse = () => useAdminWrite(deleteCourse, "courses");

export const useReorderCourses = () => useAdminWrite(updateCourseOrder, "courses");

export const useAdminInstructors = () => useAdminRead("instructors", fetchAllInstructors);

export const useUpdateInstructor = () =>
  useAdminWrite(({ id, updates }: Update) => updateInstructor(id, updates));

export const useSuspendInstructor = () => useAdminWrite(suspendInstructor, "courses");

export const useAdminStudents = () => useAdminRead("students", fetchAllStudents);

export const useUpdateStudent = () =>
  useAdminWrite(({ id, updates }: Update) => updateStudent(id, updates));

export const useAdminSessions = () => useAdminRead("sessions", fetchAllSessions);

export const useUpdateAdminSession = () =>
  useAdminWrite(({ id, updates }: Update) => updateSession(id, updates), "courses");

export const useDeleteAdminSession = () => useAdminWrite(deleteSession, "courses");

export const useAdminEnrollments = () => useAdminRead("enrollments", fetchCourseEnrollments);

export const useUpdateEnrollmentStatus = () =>
  useAdminWrite(
    ({ id, status }: { id: string; status: string }) => updateEnrollmentStatus(id, status),
    "courses",
  );

export const useSendBulkEmail = () => useMutation({ mutationFn: sendBulkEmailToStudents });

export const useAdminTopics = () => useAdminRead("topics", fetchAdminTopics);

export const useUpdateAdminTopic = () =>
  useAdminWrite(
    ({ id, patch }: { id: string; patch: Parameters<typeof updateTopic>[1] }) =>
      updateTopic(id, patch),
    "community",
  );

export const useDeleteAdminTopic = () => useAdminWrite(deleteTopic, "community");

const SERIES = {
  signups: fetchUserSignups,
  courses: fetchCoursesCreated,
  enrollments: fetchEnrollmentsOverTime,
  activeStudents: fetchActiveStudents,
  care: fetchCareResourcesOverTime,
  questions: fetchCommunityQuestions,
  answers: fetchCommunityAnswers,
};
export type SeriesKey = keyof typeof SERIES;
export type Point = { date: string; value: number };

export const useAnalytics = (range: string) =>
  useQuery({
    queryKey: [KEY, "analytics", range],
    queryFn: async () => {
      const entries = Object.entries(SERIES).map(async ([k, load]) => [k, await load(range)]);
      return Object.fromEntries(await Promise.all(entries)) as Record<SeriesKey, Point[]>;
    },
    staleTime: 0,
  });

export function useBulkUpload() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: {
      file: File;
      user: { id: string };
      onProgress: (current: number, total: number) => void;
    }) => bulkUploadResources(v.file, v.user, v.onProgress),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [KEY] });
      qc.invalidateQueries({ queryKey: ["care"] });
    },
    onError: (err) => toast.error(`Upload failed: ${err.message}`),
  });
}

// claims change the badge and the owner of a card, so the public caches go too
export const useAdminClaims = () => useAdminRead("claims", getClaims);

export const useApproveClaim = () =>
  useAdminWrite(
    async (id: string) => {
      await approveClaim(id);
      trackEvent("claim_approved");
    },
    "care",
    "profile",
  );

type Review = { id: string; why: string };

export const useRejectClaim = () => useAdminWrite(({ id, why }: Review) => rejectClaim(id, why));

export const useRevokeClaim = () =>
  useAdminWrite(({ id, why }: Review) => revokeClaim(id, why), "care", "profile");

export const useAdminDisputes = () => useAdminRead("disputes", getDisputes);

export const useResolveDispute = () => useAdminWrite(resolveDispute, "care");

export const useAdminCardEdits = () => useAdminRead("card-edits", getCardEdits);

export const useReverifyClaim = () =>
  useAdminWrite(
    ({ id, expiry }: { id: string; expiry: string }) => reverifyClaim(id, expiry),
    "care",
  );

export const useAdminReports = () => useAdminRead("reports", getReports);

export const useAdminCredentials = () => useAdminRead("credentials", getAdminCredentials);

export const useSetReportStatus = () =>
  useAdminWrite(({ id, status }: { id: string; status: "resolved" | "dismissed" }) =>
    setReportStatus(id, status),
  );
