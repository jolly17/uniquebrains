import {
  BarChart3,
  BookOpen,
  CalendarDays,
  CircleHelp,
  ClipboardList,
  GraduationCap,
  HeartPulse,
  Mail,
  MessageSquareText,
  Plus,
  Star,
  Upload,
  UsersRound,
  type LucideIcon,
} from "lucide-react";

export type Stats = Record<
  | "total_courses"
  | "total_instructors"
  | "total_students"
  | "total_enrollments"
  | "total_topics"
  | "total_care_resources"
  | "total_questions"
  | "total_reviews",
  number
>;

export const CARDS: { key: keyof Stats; icon: LucideIcon; label: string; to?: string }[] = [
  { key: "total_courses", icon: BookOpen, label: "Total courses", to: "/admin/courses" },
  { key: "total_instructors", icon: GraduationCap, label: "Teachers with courses", to: "/admin/instructors" },
  { key: "total_students", icon: UsersRound, label: "Members", to: "/admin/students" },
  { key: "total_enrollments", icon: ClipboardList, label: "Enrollments", to: "/admin/enrollments" },
  { key: "total_topics", icon: MessageSquareText, label: "Community topics", to: "/admin/topics" },
  { key: "total_questions", icon: CircleHelp, label: "Community questions" },
  {
    key: "total_care_resources",
    icon: HeartPulse,
    label: "Care resources",
    to: "/admin/care-resources",
  },
  { key: "total_reviews", icon: Star, label: "Care reviews" },
];

export const ACTIONS: { icon: LucideIcon; label: string; to: string }[] = [
  { icon: Plus, label: "Create course", to: "/teach/create-course" },
  { icon: MessageSquareText, label: "Add topic", to: "/community/create-topic" },
  { icon: Upload, label: "Upload resources", to: "/admin/care-resources" },
  { icon: BarChart3, label: "View analytics", to: "/admin/analytics" },
  { icon: Mail, label: "Email students", to: "/admin/enrollments" },
  { icon: CalendarDays, label: "Manage sessions", to: "/admin/sessions" },
];
