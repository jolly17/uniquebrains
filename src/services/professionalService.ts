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
  const resolution = typeof input === "string" ? undefined : input.resolution;
  const { error } = await supabase
    .from("care_claim_disputes")
    .update({
      status: "resolved",
      resolved_at: new Date().toISOString(),
      ...(resolution !== undefined && { resolution_note: resolution }),
    })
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
}) {
  const { data, error } = await supabase.rpc("find_similar_resources", {
    search_name: params.name.trim(),
    search_city: params.city?.trim() || null,
    search_milestone: params.milestone || null,
  });
  if (error) throw error;
  return (data ?? []) as SimilarResource[];
}

export type Credential = {
  id: string;
  user_id: string;
  profession: string;
  organization: string | null;
  license_number: string;
  license_expires_at: string | null;
  proof_url: string | null;
  notes: string | null;
  status: "pending" | "approved" | "rejected" | "revoked";
  reason: string | null;
  verified_until: string | null;
  reviewed_at: string | null;
  created_at: string;
};

export async function submitCredential(userId: string, v: CredentialValues) {
  const proof = await uploadProof(userId, v.proofLink, v.proofFile);
  const { data, error } = await supabase
    .from("care_credentials")
    .insert({
      user_id: userId,
      profession: v.profession,
      organization: v.organization || null,
      license_number: v.license,
      license_expires_at: v.licenseExpiresAt || null,
      proof_url: proof,
      notes: v.notes || null,
    })
    .select("*")
    .single();
  if (error) throw error;
  return data as Credential;
}

export async function getMyCredentials(userId: string) {
  const { data, error } = await supabase
    .from("care_credentials")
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
  status: "pending" | "approved" | "rejected";
  reason: string | null;
  reviewed_at: string | null;
  created_at: string;
  profiles?: { first_name: string; last_name: string; email: string } | null;
  care_resources?: { id: string; name: string; milestone: string } | null;
};

export async function submitRequest(input: {
  userId: string;
  resourceId?: string | null;
  kind: "claim" | "join" | "create";
  practice?: CreatePracticeValues;
  message?: string;
}) {
  const { data, error } = await supabase
    .from("care_requests")
    .insert({
      user_id: input.userId,
      resource_id: input.resourceId ?? null,
      kind: input.kind,
      payload: input.practice ?? null,
      message: input.message || null,
    })
    .select("*")
    .single();
  if (error) throw error;
  return data as CareRequest;
}

export async function sendWorkEmailConfirmation(input: { resourceId: string; email: string }) {
  const { data, error } = await supabase.functions.invoke("send-work-email-confirmation", {
    body: { resourceId: input.resourceId, email: input.email },
  });
  if (error) throw error;
  return data;
}

export async function confirmWorkEmail(token: string) {
  const { data, error } = await supabase.rpc("confirm_work_email", { token });
  if (error) throw error;
  return data;
}

export type CareMember = {
  id: string;
  resource_id: string;
  user_id: string;
  role: "owner" | "member";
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
      "id, resource_id, user_id, role, created_at, profiles:user_id (id, first_name, last_name, email, avatar_url, professional_title)",
    )
    .eq("resource_id", resourceId)
    .order("created_at", { ascending: true });
  if (error) throw error;
  return (data ?? []) as unknown as CareMember[];
}

export async function removeMember(resourceId: string, userId: string) {
  const { error } = await supabase
    .from("care_members")
    .delete()
    .eq("resource_id", resourceId)
    .eq("user_id", userId);
  if (error) throw error;
}

export async function leaveTeam(resourceId: string, userId: string) {
  const { error } = await supabase
    .from("care_members")
    .delete()
    .eq("resource_id", resourceId)
    .eq("user_id", userId);
  if (error) throw error;
}

export async function transferOwnership(resourceId: string, newOwnerId: string) {
  const { error } = await supabase.rpc("transfer_care_ownership", {
    resource: resourceId,
    new_owner: newOwnerId,
  });
  if (error) throw error;
}

export async function getAdminRequests() {
  const { data, error } = await supabase
    .from("care_requests")
    .select(
      "*, profiles:user_id (first_name, last_name, email), care_resources:resource_id (id, name, milestone)",
    )
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as CareRequest[];
}

export async function approveRequest(id: string) {
  const { error } = await supabase.rpc("approve_care_request", { request: id });
  if (error) throw error;
}

export async function rejectRequest(id: string, why: string) {
  const { error } = await supabase.rpc("reject_care_request", { request: id, why });
  if (error) throw error;
}

export async function approveCredential(id: string) {
  const { data, error } = await supabase.rpc("approve_credential", { credential: id });
  if (error) throw error;
  await dropProof(data);
}

export async function rejectCredential(id: string, why: string) {
  const { data, error } = await supabase.rpc("reject_credential", { credential: id, why });
  if (error) throw error;
  await dropProof(data);
}

export async function reverifyCredential(id: string, licenseExpiry: string) {
  const { error } = await supabase.rpc("reverify_credential", {
    credential: id,
    new_license_expiry: licenseExpiry || null,
  });
  if (error) throw error;
}

export async function revokeCredential(id: string, why: string) {
  const { error } = await supabase.rpc("revoke_credential", { credential: id, why });
  if (error) throw error;
}

export async function setEditsFrozen(resourceId: string, frozen: boolean) {
  const { error } = await supabase
    .from("care_resources")
    .update({ edits_frozen: frozen })
    .eq("id", resourceId);
  if (error) throw error;
}

export async function replyToCourseReview(reviewId: string, reply: string) {
  const { error } = await supabase
    .from("reviews")
    .update({ instructor_reply: reply, replied_at: new Date().toISOString() })
    .eq("id", reviewId);
  if (error) throw error;
}

export async function replyToCareReview(reviewId: string, reply: string) {
  const { error } = await supabase
    .from("care_reviews")
    .update({ provider_reply: reply, replied_at: new Date().toISOString() })
    .eq("id", reviewId);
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
  role: "owner" | "member";
};

export async function getMyCareListings(userId: string): Promise<MyCareListing[]> {
  const cols =
    "id, name, milestone, city, state, rating, review_count, claimed_by, edits_frozen, phone, email, website, hours, description, tags";
  const [membersRes, ownedRes] = await Promise.all([
    supabase
      .from("care_members")
      .select(`role, care_resources:resource_id (${cols})`)
      .eq("user_id", userId),
    supabase.from("care_resources").select(cols).eq("claimed_by", userId),
  ]);
  if (membersRes.error) throw membersRes.error;
  if (ownedRes.error) throw ownedRes.error;

  const byId = new Map<string, MyCareListing>();
  for (const row of (membersRes.data ?? []) as unknown as {
    role: "owner" | "member";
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
    .from("care_requests")
    .select("*, care_resources:resource_id (id, name, milestone)")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as CareRequest[];
}

export type ProfileCareListing = {
  id: string;
  name: string;
  milestone: string;
  city: string | null;
  state: string | null;
  rating: number | null;
  review_count: number | null;
  role: "owner" | "member";
  isCurrent: boolean;
};

export async function getCareListingsForProfile(userId: string): Promise<ProfileCareListing[]> {
  const cols = "id, name, milestone, city, state, rating, review_count";
  const [membersRes, ownedRes, pastRes] = await Promise.all([
    supabase
      .from("care_members")
      .select(`role, care_resources:resource_id (${cols})`)
      .eq("user_id", userId),
    supabase.from("care_resources").select(cols).eq("claimed_by", userId),
    supabase
      .from("care_claims")
      .select(`status, care_resources:resource_id (${cols})`)
      .eq("user_id", userId)
      .eq("status", "revoked"),
  ]);
  if (membersRes.error) throw membersRes.error;
  if (ownedRes.error) throw ownedRes.error;

  const byId = new Map<string, ProfileCareListing>();
  for (const row of (membersRes.data ?? []) as unknown as {
    role: "owner" | "member";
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
    care_resources: Omit<ProfileCareListing, "role" | "isCurrent"> | null;
  }[]) {
    if (row.care_resources && !byId.has(row.care_resources.id)) {
      byId.set(row.care_resources.id, {
        ...row.care_resources,
        role: "owner",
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
    .from("care_requests")
    .select("id", { count: "exact", head: true })
    .eq("resource_id", resourceId)
    .eq("kind", "join")
    .eq("status", "pending");
  if (error) return 0;
  return count ?? 0;
}

export type AdminCredential = Credential & {
  profiles?: { first_name: string; last_name: string; email: string } | null;
};

export async function getAdminCredentials() {
  const { data, error } = await supabase
    .from("care_credentials")
    .select("*, profiles:user_id (first_name, last_name, email)")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as AdminCredential[];
}
