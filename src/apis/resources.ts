import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import {
  createResource,
  deleteResource,
  getResources,
  type NewResource,
} from "@/services/resourceService";

const key = (courseId: string) => ["resources", courseId] as const;

export const useResources = (courseId: string) =>
  useQuery({
    queryKey: key(courseId),
    queryFn: () => getResources(courseId),
    enabled: !!courseId,
  });

export function useAddResource(courseId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: NewResource) => createResource(courseId, input),
    onSuccess: () => {
      toast.success("Resource added");
      return qc.invalidateQueries({ queryKey: key(courseId) });
    },
    onError: (error) => toast.error(error.message),
  });
}

export function useDeleteResource(courseId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: deleteResource,
    onSuccess: () => qc.invalidateQueries({ queryKey: key(courseId) }),
    onError: (error) => toast.error(error.message),
  });
}
