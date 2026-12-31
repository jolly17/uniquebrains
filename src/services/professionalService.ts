import { supabase } from "@/lib/supabase";
import type {
  CardValues,
  ClaimValues,
  CreatePracticeValues,
  CredentialValues,
  DisputeValues,
} from "@/schema/professional";

const BUCKET = "claim-proofs";

async function uploadProof(userId: string, proofLink?: string, proofFile?: File) {
  if (!proofFile) return proofLink || null;
  const ext = proofFile.name.split(".").pop() || "pdf";
  const path = `${userId}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from(BUCKET).upload(path, proofFile);
  if (error) throw error;
  return path;
}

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
  status: "awaiting_email" | "awaiting_owner" | "pending" | "approved" | "rejected";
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
  const proof = await uploadProof(userId, v.proofLink, v.proofFile);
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

// anonymous questions have no public_author_id, so they never show up here
export async function getQuestionsBy(userId: string) {
  const { data, error } = await supabase
    .from("questions")
    .select("id, title, answer_count, created_at, topics (slug)")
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

export async function resolveDispute(input: string | { id: string; resolution?: string }) {
  const id = typeof input === "string" ? input : input.id;
  const note = typeof input === "string" ? undefined : input.resolution?.trim();
  const resolution = note ? note.slice(0, 100) : "Resolved";
  const { error } = await supabase.rpc("resolve_dispute", {
    p_dispute: id,
    p_resolution: resolution,
    p_note: note || null,
  });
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

export type SimilarResource = {
  id: string;
  name: string;
  milestone: string;
  city: string | null;
  state: string | null;
  address: string | null;
  claimed_by: string | null;
};

export async function findSimilarResources(params: {
  name: string;
  city?: string;
  milestone?: string;
  address?: string;
  phone?: string;
  website?: string;
}) {
  const { data, error } = await supabase.rpc("find_similar_resources", {
    p_name: params.name.trim(),
    p_address: params.address?.trim() || params.city?.trim() || null,
    p_phone: params.phone?.trim() || null,
    p_website: params.website?.trim() || null,
  });
  if (error) throw error;
  return (data ?? []) as SimilarResource[];
}

export type Credential = {
  id: string;
  user_id: string;
  profession: string;
  country?: string;
  regulator?: string;
  organization?: string | null;
  license_number: string;
  license_expires_at: string | null;
  proof_url: string | null;
  notes?: string | null;
  status: "pending" | "approved" | "rejected" | "lapsed" | "revoked";
  reason: string | null;
  verified_until: string | null;
  reviewed_at: string | null;
  created_at: string;
};

export async function submitCredential(userId: string, v: CredentialValues) {
  const proof = await uploadProof(userId, v.proofLink, v.proofFile);
  const rawCountry = v.country?.trim().toUpperCase() ?? "";
  const country = /^[A-Z]{2}$/.test(rawCountry) ? rawCountry : "ZZ";
  const rawRegulator = v.regulator?.trim() || v.organization?.trim() || "Self-reported";
  const regulator = rawRegulator.length >= 2 ? rawRegulator.slice(0, 200) : "Self-reported";

  const { data: credId, error: rpcError } = await supabase.rpc("submit_credential", {
    p_profession: v.profession,
    p_country: country,
    p_regulator: regulator,
    p_license_number: v.license,
    p_license_expires_at: v.licenseExpiresAt || null,
    p_proof_url: proof,
  });
  if (rpcError) throw rpcError;

  const { data, error } = await supabase
    .from("professional_credentials")
    .select("*")
    .eq("id", credId)
    .single();
  if (error) throw error;
  return data as Credential;
}

export async function getMyCredentials(userId: string) {
  const { data, error } = await supabase
    .from("professional_credentials")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as Credential[];
}

export type CareRequest = {
  id: string;
  user_id: string;
  resource_id: string | null;
  kind: "claim" | "join" | "create";
  payload: Record<string, unknown> | null;
  message: string | null;
  status: "awaiting_email" | "awaiting_owner" | "pending" | "approved" | "rejected";
  reason: string | null;
  reviewed_at: string | null;
  created_at: string;
  profiles?: { first_name: string; last_name: string; email: string } | null;
  care_resources?: { id: string; name: string; milestone: string } | null;
};

type CareClaimRequestRow = {
  id: string;
  user_id: string;
  resource_id: string | null;
  type: "claim" | "join" | "create";
  work_email: string | null;
  status: CareRequest["status"];
  reason: string | null;
  reviewed_at: string | null;
  created_at: string;
  profiles?: { first_name: string; last_name: string; email: string } | null;
  care_resources?: { id: string; name: string; milestone: string } | null;
};

function toCareRequest(row: CareClaimRequestRow): CareRequest {
  return {
    id: row.id,
    user_id: row.user_id,
    resource_id: row.resource_id,
    kind: row.type,
    payload: row.work_email ? { email: row.work_email } : null,
    message: null,
    status: row.status,
    reason: row.reason,
    reviewed_at: row.reviewed_at,
    created_at: row.created_at,
    profiles: row.profiles ?? null,
    care_resources: row.care_resources ?? null,
  };
}

function extractWorkEmail(input: {
  workEmail?: string;
  practice?: CreatePracticeValues;
  message?: string;
}): string | null {
  if (input.workEmail?.trim()) return input.workEmail.trim();
  if (input.practice?.email?.trim()) return input.practice.email.trim();
  const match = input.message?.match(/Work email:\s*([^\s|]+)/i);
  return match?.[1]?.trim() || null;
}

export async function submitRequest(input: {
  userId: string;
  resourceId?: string | null;
  kind: "claim" | "join" | "create";
  role?: "owner" | "practitioner";
  credentialId?: string;
  workEmail?: string;
  practice?: CreatePracticeValues;
  message?: string;
}) {
  let credentialId = input.credentialId;
  if (!credentialId) {
    const { data: creds, error: credErr } = await supabase
      .from("professional_credentials")
      .select("id, status")
      .eq("user_id", input.userId)
      .in("status", ["approved", "pending"])
      .order("created_at", { ascending: false });
    if (credErr) throw credErr;
    const preferred = creds?.find((c) => c.status === "approved") ?? creds?.[0];
    if (!preferred) {
      throw new Error("Please submit a professional credential first.");
    }
    credentialId = preferred.id;
  }

  const p = input.practice;
  const card =
    input.kind === "create" && p
      ? {
          kind: p.kind,
          name: p.name,
          milestone: p.milestone,
          service_mode: p.serviceMode,
          address: p.address || null,
          city: p.city || null,
          state: p.state || null,
          country: p.country || null,
          lat: p.lat ?? null,
          lng: p.lng ?? null,
          phone: p.phone || null,
          email: p.email || null,
          website: p.website || null,
          description: p.description || null,
          tags: p.services
            ? p.services
                .split(",")
                .map((s) => s.trim())
                .filter(Boolean)
            : [],
        }
      : null;

  const { data: requestId, error: rpcError } = await supabase.rpc("submit_request", {
    p_type: input.kind,
    p_resource: input.resourceId ?? null,
    p_role: input.role ?? (input.kind === "join" ? "practitioner" : "owner"),
    p_credential: credentialId,
    p_work_email: extractWorkEmail(input),
    p_card: card,
  });
  if (rpcError) throw rpcError;

  const { data, error } = await supabase
    .from("care_claims")
    .select(
      "id, user_id, resource_id, type, work_email, status, reason, reviewed_at, created_at, care_resources:resource_id (id, name, milestone)",
    )
    .eq("id", requestId)
    .single();
  if (error) throw error;
  return toCareRequest(data as unknown as CareClaimRequestRow);
}

export async function sendWorkEmailConfirmation(
  input: { requestId: string } | { resourceId: string; email: string },
) {
  let requestId = "requestId" in input ? input.requestId : "";
  if (!requestId && "resourceId" in input) {
    const { data: claim, error: lookupError } = await supabase
      .from("care_claims")
      .select("id")
      .eq("resource_id", input.resourceId)
      .eq("status", "awaiting_email")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (lookupError) throw lookupError;
    if (!claim) throw new Error("No pending email confirmation found for this listing.");
    requestId = claim.id;
  }

  const { data, error } = await supabase.functions.invoke("send-work-email-confirmation", {
    body: { requestId },
  });
  if (error) throw error;
  return data;
}

export async function confirmWorkEmail(token: string) {
  const { data, error } = await supabase.rpc("confirm_work_email", { p_token: token });
  if (error) throw error;
  return data;
}

export type CareMember = {
  id: string;
  resource_id: string;
  user_id: string;
  role: "owner" | "practitioner";
  created_at: string;
  profiles?: {
    id: string;
    first_name: string;
    last_name: string;
    email: string;
    avatar_url?: string | null;
    professional_title?: string | null;
  } | null;
};

export async function getCareMembers(resourceId: string) {
  const { data, error } = await supabase
    .from("care_members")
    .select(
      "resource_id, user_id, role, created_at, profiles:user_id (id, first_name, last_name, email, avatar_url, professional_title)",
    )
    .eq("resource_id", resourceId)
    .eq("status", "active")
    .order("created_at", { ascending: true });
  if (error) throw error;
  return ((data ?? []) as unknown as Omit<CareMember, "id">[]).map((row) => ({
    ...row,
    id: `${row.resource_id}:${row.user_id}`,
  }));
}

export async function removeMember(resourceId: string, userId: string) {
  const { error } = await supabase.rpc("remove_member", {
    p_resource: resourceId,
    p_user: userId,
  });
  if (error) throw error;
}

export async function leaveTeam(resourceId: string) {
  const { error } = await supabase.rpc("leave_team", {
    p_resource: resourceId,
  });
  if (error) throw error;
}

export async function transferOwnership(resourceId: string, newOwnerId: string) {
  const { error } = await supabase.rpc("transfer_ownership", {
    p_resource: resourceId,
    p_new_owner: newOwnerId,
  });
  if (error) throw error;
}

export async function getAdminRequests() {
  const { data, error } = await supabase
    .from("care_claims")
    .select(
      "id, user_id, resource_id, type, work_email, status, reason, reviewed_at, created_at, profiles:user_id (first_name, last_name, email), care_resources:resource_id (id, name, milestone)",
    )
    .in("status", ["pending", "awaiting_email", "awaiting_owner", "approved", "rejected"])
    .order("created_at", { ascending: false });
  if (error) throw error;
  return ((data ?? []) as unknown as CareClaimRequestRow[]).map(toCareRequest);
}

export async function approveRequest(id: string) {
  const { data, error } = await supabase.rpc("approve_request", { p_request: id });
  if (error) throw error;
  await dropProof(data);
}

export async function rejectRequest(id: string, why: string) {
  const { data, error } = await supabase.rpc("reject_request", { p_request: id, p_reason: why });
  if (error) throw error;
  await dropProof(data);
}

export async function approveCredential(id: string) {
  const { data, error } = await supabase.rpc("approve_credential", { p_cred: id });
  if (error) throw error;
  await dropProof(data);
}

export async function rejectCredential(id: string, why: string) {
  const { data, error } = await supabase.rpc("reject_credential", { p_cred: id, p_reason: why });
  if (error) throw error;
  await dropProof(data);
}

export async function reverifyCredential(id: string, licenseExpiry: string) {
  const { error } = await supabase.rpc("reverify_credential", {
    p_cred: id,
    p_new_expiry: licenseExpiry || null,
  });
  if (error) throw error;
}

export async function revokeCredential(id: string, why: string) {
  const { error } = await supabase.rpc("revoke_credential", { p_cred: id, p_reason: why });
  if (error) throw error;
}

export async function setEditsFrozen(resourceId: string, frozen: boolean) {
  const { error } = await supabase.rpc("set_edits_frozen", {
    p_resource: resourceId,
    p_frozen: frozen,
  });
  if (error) throw error;
}

export async function replyToCourseReview(reviewId: string, reply: string) {
  const { error } = await supabase.from("reviews").update({ reply }).eq("id", reviewId);
  if (error) throw error;
}

export async function replyToCareReview(reviewId: string, reply: string) {
  const { error } = await supabase.from("care_reviews").update({ reply }).eq("id", reviewId);
  if (error) throw error;
}

export async function archiveCourse(courseId: string, archived = true) {
  const { error } = await supabase
    .from("courses")
    .update({
      status: archived ? "archived" : "published",
      is_published: !archived,
    })
    .eq("id", courseId);
  if (error) throw error;
}

export type MyCareListing = {
  id: string;
  name: string;
  milestone: string;
  city: string | null;
  state: string | null;
  rating: number | null;
  review_count: number | null;
  claimed_by: string | null;
  edits_frozen?: boolean | null;
  phone?: string | null;
  email?: string | null;
  website?: string | null;
  hours?: string | null;
  description?: string | null;
  tags?: string[] | null;
  role: "owner" | "practitioner";
};

export async function getMyCareListings(userId: string): Promise<MyCareListing[]> {
  const cols =
    "id, name, milestone, city, state, rating, review_count, claimed_by, edits_frozen, phone, email, website, hours, description, tags";
  const [membersRes, ownedRes] = await Promise.all([
    supabase
      .from("care_members")
      .select(`role, care_resources:resource_id (${cols})`)
      .eq("user_id", userId)
      .eq("status", "active"),
    supabase.from("care_resources").select(cols).eq("claimed_by", userId),
  ]);
  if (membersRes.error) throw membersRes.error;
  if (ownedRes.error) throw ownedRes.error;

  const byId = new Map<string, MyCareListing>();
  for (const row of (membersRes.data ?? []) as unknown as {
    role: "owner" | "practitioner";
    care_resources: Omit<MyCareListing, "role"> | null;
  }[]) {
    if (row.care_resources) {
      byId.set(row.care_resources.id, { ...row.care_resources, role: row.role });
    }
  }
  for (const res of (ownedRes.data ?? []) as Omit<MyCareListing, "role">[]) {
    byId.set(res.id, { ...res, role: "owner" });
  }
  return Array.from(byId.values());
}

export async function getMyCareRequests(userId: string) {
  const { data, error } = await supabase
    .from("care_claims")
    .select(
      "id, user_id, resource_id, type, work_email, status, reason, reviewed_at, created_at, care_resources:resource_id (id, name, milestone)",
    )
    .eq("user_id", userId)
    .in("status", ["pending", "awaiting_email", "awaiting_owner", "approved", "rejected"])
    .order("created_at", { ascending: false });
  if (error) throw error;
  return ((data ?? []) as unknown as CareClaimRequestRow[]).map(toCareRequest);
}

export type ProfileCareListing = {
  id: string;
  name: string;
  milestone: string;
  city: string | null;
  state: string | null;
  rating: number | null;
  review_count: number | null;
  role: "owner" | "practitioner";
  isCurrent: boolean;
};

export async function getCareListingsForProfile(userId: string): Promise<ProfileCareListing[]> {
  const cols = "id, name, milestone, city, state, rating, review_count";
  const [membersRes, ownedRes, pastRes] = await Promise.all([
    supabase
      .from("care_members")
      .select(`role, care_resources:resource_id (${cols})`)
      .eq("user_id", userId)
      .eq("status", "active"),
    supabase.from("care_resources").select(cols).eq("claimed_by", userId),
    supabase
      .from("care_members")
      .select(`role, care_resources:resource_id (${cols})`)
      .eq("user_id", userId)
      .eq("status", "ended"),
  ]);
  if (membersRes.error) throw membersRes.error;
  if (ownedRes.error) throw ownedRes.error;
  if (pastRes.error) throw pastRes.error;

  const byId = new Map<string, ProfileCareListing>();
  for (const row of (membersRes.data ?? []) as unknown as {
    role: "owner" | "practitioner";
    care_resources: Omit<ProfileCareListing, "role" | "isCurrent"> | null;
  }[]) {
    if (row.care_resources) {
      byId.set(row.care_resources.id, { ...row.care_resources, role: row.role, isCurrent: true });
    }
  }
  for (const res of (ownedRes.data ?? []) as Omit<ProfileCareListing, "role" | "isCurrent">[]) {
    byId.set(res.id, { ...res, role: "owner", isCurrent: true });
  }
  for (const row of (pastRes.data ?? []) as unknown as {
    role: "owner" | "practitioner";
    care_resources: Omit<ProfileCareListing, "role" | "isCurrent"> | null;
  }[]) {
    if (row.care_resources && !byId.has(row.care_resources.id)) {
      byId.set(row.care_resources.id, {
        ...row.care_resources,
        role: row.role,
        isCurrent: false,
      });
    }
  }
  return Array.from(byId.values());
}

// Boolean only so listing owners never see who disputed or what they wrote.
export async function hasOpenDispute(resourceId: string) {
  const { count, error } = await supabase
    .from("care_claim_disputes")
    .select("id", { count: "exact", head: true })
    .eq("resource_id", resourceId)
    .eq("status", "open");
  if (error) return false;
  return (count ?? 0) > 0;
}

export async function getPendingJoinCount(resourceId: string) {
  const { count, error } = await supabase
    .from("care_claims")
    .select("id", { count: "exact", head: true })
    .eq("resource_id", resourceId)
    .eq("type", "join")
    .in("status", ["awaiting_owner", "pending"]);
  if (error) return 0;
  return count ?? 0;
}

export type AdminCredential = Credential & {
  profiles?: { first_name: string; last_name: string; email: string } | null;
};

export async function getAdminCredentials() {
  const { data, error } = await supabase
    .from("professional_credentials")
    .select("*, profiles:user_id (first_name, last_name, email)")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as AdminCredential[];
}
