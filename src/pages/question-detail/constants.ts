import { type ReplySort } from "@/components/community/replies";

export const SORTS: { value: ReplySort; label: string }[] = [
  { value: "top", label: "Top" },
  { value: "newest", label: "Newest" },
  { value: "oldest", label: "Oldest" },
];
