export type Course = {
  selected_days?: string[] | null;
  session_time?: string | null;
  session_duration?: number | null;
  start_date?: string | null;
  end_date?: string | null;
  has_end_date?: boolean | null;
  timezone?: string | null;
  meeting_link?: string | null;
};
