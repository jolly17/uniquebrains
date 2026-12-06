import { supabase } from "@/lib/supabase";

export type BenefitStatus = "pending" | "needs_review" | "published" | "rejected";

export type BenefitFields = {
  title: string;
  summary: string | null;
  discount_text: string | null;
  eligibility: string | null;
  proof_required: string[];
  how_to_claim: string | null;
  region: string | null;
};

export type Benefit = BenefitFields & {
  id: string;
  source_id: string | null;
  slug: string;
  company: string;
  category: string | null;
  country: "GB" | "IN";
  source_url: string;
  status: BenefitStatus;
  requires_membership: boolean;
  extracted_json: Partial<BenefitFields> | null;
  verified_at: string | null;
  created_at: string;
  updated_at: string;
};

export type BenefitSource = {
  id: string;
  company: string;
  url: string;
  country: "GB" | "IN";
  category: string | null;
  content_hash: string | null;
  last_checked_at: string | null;
  last_changed_at: string | null;
  last_error: string | null;
  fail_count: number;
  active: boolean;
};

const OFFER_KEYS = [
  "title",
  "summary",
  "discount_text",
  "eligibility",
  "proof_required",
  "how_to_claim",
  "region",
] as const;

export async function getPublishedBenefits() {
  const { data, error } = await supabase
    .from("benefits")
    .select("*")
    .in("status", ["published", "needs_review"])
    .order("company")
    .order("title");
  if (error) throw error;
  return data as Benefit[];
}

export async function getBenefitsByStatus(status: BenefitStatus) {
  const { data, error } = await supabase
    .from("benefits")
    .select("*")
    .eq("status", status)
    .order("updated_at", { ascending: false });
  if (error) throw error;
  return data as Benefit[];
}

export async function approveBenefit(benefit: Benefit) {
  const patch: Record<string, unknown> = {
    status: "published",
    verified_at: new Date().toISOString(),
  };
  // a changed page: take the new scrape into the live columns
  if (benefit.status === "needs_review" && benefit.extracted_json) {
    for (const key of OFFER_KEYS) {
      if (key in benefit.extracted_json) patch[key] = benefit.extracted_json[key];
    }
    if ("proof_required" in patch && !Array.isArray(patch.proof_required)) {
      patch.proof_required = [];
    }
  }
  return updateBenefit(benefit.id, patch);
}

export async function rejectBenefit(id: string) {
  return updateBenefit(id, { status: "rejected" });
}

export async function updateBenefit(id: string, fields: Record<string, unknown>) {
  const { data, error } = await supabase
    .from("benefits")
    .update({ ...fields, updated_at: new Date().toISOString() })
    .eq("id", id)
    .select()
    .single();
  if (error) throw error;
  return data as Benefit;
}

export async function getSources() {
  const { data, error } = await supabase.from("benefit_sources").select("*").order("company");
  if (error) throw error;
  return data as BenefitSource[];
}

export async function addSource(source: {
  company: string;
  url: string;
  category: string;
  country: string;
}) {
  const { data, error } = await supabase.from("benefit_sources").insert([source]).select().single();
  if (error) throw error;
  return data as BenefitSource;
}
