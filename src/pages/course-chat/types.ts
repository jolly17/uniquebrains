export type Thread = {
  student: { id: string; full_name: string };
  unreadCount: number;
  lastMessage?: { content: string; created_at: string } | null;
};
