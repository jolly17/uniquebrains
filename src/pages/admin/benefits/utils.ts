import type { Row } from "@/components/admin/EditModal";
import type { Benefit } from "@/services/benefitsService";

export const show = (v: unknown) =>
  Array.isArray(v) ? v.join("\n") || "—" : v == null || v === "" ? "—" : String(v);

export const toForm = (b: Benefit): Row => ({
  company: b.company,
  title: b.title,
  discount_text: b.discount_text ?? "",
  summary: b.summary ?? "",
  eligibility: b.eligibility ?? "",
  proof_required: (b.proof_required ?? []).join("\n"),
  how_to_claim: b.how_to_claim ?? "",
  region: b.region ?? "",
  category: b.category ?? "",
  country: b.country,
  source_url: b.source_url,
  requires_membership: String(b.requires_membership),
});

export const blankToNull = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : null);

export const fromForm = (f: Row) => ({
  company: String(f.company).trim(),
  title: String(f.title).trim(),
  discount_text: blankToNull(f.discount_text),
  summary: blankToNull(f.summary),
  eligibility: blankToNull(f.eligibility),
  proof_required: String(f.proof_required ?? "")
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean),
  how_to_claim: blankToNull(f.how_to_claim),
  region: blankToNull(f.region),
  category: blankToNull(f.category),
  country: f.country,
  source_url: String(f.source_url).trim(),
  requires_membership: f.requires_membership === "true",
});
