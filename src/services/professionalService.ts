import { supabase } from "@/lib/supabase";
import type { CardValues, ClaimValues, DisputeValues } from "@/schema/professional";

const BUCKET = "claim-proofs";

export type Claim = {
  id: string;
  resource_id: string;
  user_id: string;
  profession: string;
  organization: string;
  work_email_or_website: string;
  license_number: string;
  proof_url: string | null;
  verified_until: string | null;
  license_expires_at: string | null;
  status: "pending" | "approved" | "rejected";
  reason: string | null;
  reviewed_at: string | null;
  created_at: string;
  profiles?: { first_name: string; last_name: string; email: string } | null;
  care_resources?: { id: string; name: string; milestone: string } | null;
};

export async function getMyClaim(resourceId: string, userId: string) {
  const { data, error } = await supabase
    .from("care_claims")
    .select("id, status, reason")
    .eq("resource_id", resourceId)
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  return data as Pick<Claim, "id" | "status" | "reason"> | null;
}

export async function submitClaim(resourceId: string, userId: string, v: ClaimValues) {
  let proof = v.proofLink || null;
  if (v.proofFile) {
    const ext = v.proofFile.name.split(".").pop() || "pdf";
    proof = `${userId}/${crypto.randomUUID()}.${ext}`;
    const { error } = await supabase.storage.from(BUCKET).upload(proof, v.proofFile);
    if (error) throw error;
  }
  const { error } = await supabase.from("care_claims").insert({
    resource_id: resourceId,
    user_id: userId,
    profession: v.profession,
    organization: v.organization,
    work_email_or_website: v.contact,
    license_number: v.license,
    license_expires_at: v.licenseExpiresAt || null,
    proof_url: proof,
  });
  if (error) throw error;
}

// admin queue, newest first
export async function getClaims() {
  const { data, error } = await supabase
    .from("care_claims")
    .select(
      "*, profiles:user_id (first_name, last_name, email), care_resources:resource_id (id, name, milestone)",
    )
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as Claim[];
}

// proof files are private, admins open them through a short link
export async function getProofLink(proof: string) {
  if (/^https?:\/\//i.test(proof)) return proof;
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(proof, 300);
  if (error) throw error;
  return data.signedUrl;
}

// the functions hand back the proof path, the file goes once the claim is reviewed
async function dropProof(path: string | null) {
  if (path && !/^https?:\/\//i.test(path)) await supabase.storage.from(BUCKET).remove([path]);
}

export async function approveClaim(id: string) {
  const { data, error } = await supabase.rpc("approve_claim", { claim: id });
  if (error) throw error;
  await dropProof(data);
}

export async function rejectClaim(id: string, why: string) {
  const { data, error } = await supabase.rpc("reject_claim", { claim: id, why });
  if (error) throw error;
  await dropProof(data);
}

export async function revokeClaim(id: string, why: string) {
  const { error } = await supabase.rpc("revoke_claim", { claim: id, why });
  if (error) throw error;
}

export async function reverifyClaim(id: string, licenseExpiry: string) {
  const { error } = await supabase.rpc("reverify_claim", {
    claim: id,
    new_license_expiry: licenseExpiry || null,
  });
  if (error) throw error;
}

export async function updateOwnCard(resourceId: string, v: CardValues) {
  const { data, error } = await supabase
    .from("care_resources")
    .update({
      phone: v.phone || null,
      email: v.email || null,
      website: v.website || null,
      hours: v.hours || null,
      description: v.description || null,
      tags: v.services
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
    })
    .eq("id", resourceId)
    .select("*")
    .single();
  if (error) throw error;
  return data;
}

// listings a person owns
export async function getCardsOf(userId: string) {
  const { data, error } = await supabase
    .from("care_resources")
    .select("id, name, milestone, city, state, tags")
    .eq("claimed_by", userId);
  if (error) throw error;
  return data ?? [];
}

export async function getAnswersBy(userId: string) {
  const { data, error } = await supabase
    .from("answers")
    .select(
      "id, content, created_at, question_id, questions:question_id (id, title, topics (slug))",
    )
    .eq("public_author_id", userId)
    .order("created_at", { ascending: false })
    .limit(5);
  if (error) throw error;
  return data ?? [];
}

export type Dispute = {
  id: string;
  resource_id: string;
  message: string;
  status: "open" | "resolved";
  created_at: string;
  profiles?: { first_name: string; last_name: string; email: string } | null;
  care_resources?: { id: string; name: string; milestone: string } | null;
};

export type CardEdit = {
  id: string;
  changes: Record<string, { from: unknown; to: unknown }>;
  created_at: string;
  profiles?: { first_name: string; last_name: string } | null;
  care_resources?: { id: string; name: string; milestone: string } | null;
};

export async function submitDispute(resourceId: string, userId: string, v: DisputeValues) {
  const { error } = await supabase
    .from("care_claim_disputes")
    .insert({ resource_id: resourceId, user_id: userId, message: v.message });
  if (error) throw error;
}

export async function getDisputes() {
  const { data, error } = await supabase
    .from("care_claim_disputes")
    .select(
      "*, profiles:user_id (first_name, last_name, email), care_resources:resource_id (id, name, milestone)",
    )
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as Dispute[];
}

export async function resolveDispute(id: string) {
  const { error } = await supabase
    .from("care_claim_disputes")
    .update({ status: "resolved", resolved_at: new Date().toISOString() })
    .eq("id", id);
  if (error) throw error;
}

// what claimants changed on their listings, newest first
export async function getCardEdits() {
  const { data, error } = await supabase
    .from("care_resource_edits")
    .select(
      "id, changes, created_at, profiles:user_id (first_name, last_name), care_resources:resource_id (id, name, milestone)",
    )
    .order("created_at", { ascending: false })
    .limit(50);
  if (error) throw error;
  return (data ?? []) as unknown as CardEdit[];
}
