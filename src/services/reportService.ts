import { supabase } from "@/lib/supabase";
import { withEmails } from "@/services/shared";
import type { ReportKind, ReportValues } from "@/schema/report";

export type Report = {
  id: string;
  reporter_id: string;
  target_kind: ReportKind;
  target_id: string;
  reason: string;
  link: string | null;
  status: "open" | "resolved" | "dismissed";
  resolved_at: string | null;
  created_at: string;
  reporter?: { first_name: string; last_name: string; email: string } | null;
};

export async function submitReport(
  userId: string,
  target: { kind: ReportKind; id: string; link?: string },
  v: ReportValues,
) {
  const { error } = await supabase.from("reports").insert({
    reporter_id: userId,
    target_kind: target.kind,
    target_id: target.id,
    reason: v.note ? `${v.reason}: ${v.note}` : v.reason,
    link: target.link ?? null,
  });
  if (error) throw error;
}

// newest first, for admins
export async function getReports() {
  const { data, error } = await supabase
    .from("reports")
    .select("*, reporter:reporter_id (first_name, last_name)")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (await withEmails(data ?? [], "reporter_id", "reporter")) as Report[];
}

export async function setReportStatus(id: string, status: "resolved" | "dismissed") {
  const { error } = await supabase.from("reports").update({ status }).eq("id", id);
  if (error) throw error;
}
