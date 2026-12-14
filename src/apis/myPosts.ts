import { useQuery } from "@tanstack/react-query";

import { useAuth } from "@/context/AuthContext";
import { getMyAnonymousPosts } from "@/services/communityService";

export const MY_POSTS = "my-anonymous-posts";

// anonymous posts carry no author, so your own are looked up separately
export function useIsMine() {
  const { user } = useAuth();
  const { data } = useQuery({
    queryKey: [MY_POSTS, user?.id],
    queryFn: getMyAnonymousPosts,
    enabled: !!user,
  });
  return (authorId?: string | null, postId?: string) =>
    !!user && (authorId === user.id || (!!postId && !!data?.includes(postId)));
}
