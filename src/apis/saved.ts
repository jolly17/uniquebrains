import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import {
  getSavedItems,
  saveItem,
  unsaveItem,
  type SavedItem,
  type SavedRef,
} from "@/services/savedService";

const key = (userId?: string) => ["saved", userId] as const;

const query = (userId?: string) => ({
  queryKey: key(userId),
  queryFn: () => getSavedItems(userId!),
  enabled: !!userId,
});

export const useSavedItems = (userId?: string) => useQuery(query(userId));

// every button on a page shares the one list
export const useIsSaved = ({ courseId, resourceId }: SavedRef, userId?: string) =>
  useQuery({
    ...query(userId),
    select: (items: SavedItem[]) =>
      items.some((i) => (courseId ? i.course_id === courseId : i.resource_id === resourceId)),
  });

export function useToggleSaved(userId?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ saved, ...ref }: SavedRef & { saved: boolean }) =>
      saved ? saveItem(userId!, ref) : unsaveItem(userId!, ref),
    onSuccess: () => qc.invalidateQueries({ queryKey: key(userId) }),
    onError: (error) => {
      console.error("Error saving:", error);
      toast.error("Couldn't update your saved list. Please try again.");
    },
  });
}
