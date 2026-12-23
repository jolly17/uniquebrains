import { useQuery } from "@tanstack/react-query";

import {
  getCareReviewsBy,
  getCareReviewsFor,
  getCommunityCounts,
  getCourseReviewsBy,
  getMyAnswers,
  getMyQuestions,
} from "@/services/dashboardService";

export const useCourseReviewsBy = (userId?: string) =>
  useQuery({
    queryKey: ["dashboard", "course-reviews-by", userId],
    queryFn: () => getCourseReviewsBy(userId!),
    enabled: !!userId,
  });

export const useCareReviewsBy = (userId?: string) =>
  useQuery({
    queryKey: ["dashboard", "care-reviews-by", userId],
    queryFn: () => getCareReviewsBy(userId!),
    enabled: !!userId,
  });

export const useCareReviewsFor = (resourceIds: string[]) =>
  useQuery({
    queryKey: ["dashboard", "care-reviews-for", resourceIds],
    queryFn: () => getCareReviewsFor(resourceIds),
    enabled: resourceIds.length > 0,
  });

export const useCommunityCounts = (userId?: string) =>
  useQuery({
    queryKey: ["dashboard", "community-counts", userId],
    queryFn: () => getCommunityCounts(userId!),
    enabled: !!userId,
  });

export const useMyQuestions = (userId?: string) =>
  useQuery({
    queryKey: ["dashboard", "my-questions", userId],
    queryFn: () => getMyQuestions(userId!),
    enabled: !!userId,
  });

export const useMyAnswers = (userId?: string) =>
  useQuery({
    queryKey: ["dashboard", "my-answers", userId],
    queryFn: () => getMyAnswers(userId!),
    enabled: !!userId,
  });
