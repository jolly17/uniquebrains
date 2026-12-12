import type { Field } from "@/components/admin/EditModal";
import { BENEFIT_CATEGORIES, BENEFIT_COUNTRIES } from "@/data/benefits";
import type { BenefitFields } from "@/services/benefitsService";

import type { Tab } from "./types";

export const TABS: { value: Tab; label: string }[] = [
  { value: "pending", label: "Pending" },
  { value: "needs_review", label: "Needs review" },
  { value: "published", label: "Published" },
  { value: "rejected", label: "Rejected" },
  { value: "sources", label: "Sources" },
];

export const OFFER_ROWS: { key: keyof BenefitFields; label: string }[] = [
  { key: "discount_text", label: "Discount" },
  { key: "summary", label: "Summary" },
  { key: "eligibility", label: "Who can get it" },
  { key: "proof_required", label: "Proof accepted" },
  { key: "how_to_claim", label: "How to claim" },
  { key: "region", label: "Region" },
];

export const CATEGORY_OPTIONS = BENEFIT_CATEGORIES.map((c) => ({ value: c.value, label: c.label }));
export const COUNTRY_OPTIONS = BENEFIT_COUNTRIES.map((c) => ({ value: c.code, label: c.name }));

export const EDIT_FIELDS: Field[] = [
  { key: "company", label: "Company", required: true },
  { key: "title", label: "Title", required: true },
  { key: "discount_text", label: "Discount" },
  { key: "summary", label: "Summary", type: "textarea" },
  { key: "eligibility", label: "Who can get it", type: "textarea" },
  { key: "proof_required", label: "Proof accepted (one per line)", type: "textarea" },
  { key: "how_to_claim", label: "How to claim", type: "textarea" },
  { key: "region", label: "Region" },
  { key: "category", label: "Category", type: "select", options: CATEGORY_OPTIONS },
  { key: "country", label: "Country", type: "select", options: COUNTRY_OPTIONS },
  { key: "source_url", label: "Source URL", type: "url", required: true },
  {
    key: "requires_membership",
    label: "Needs a paid membership?",
    type: "select",
    options: [
      { value: "false", label: "No" },
      { value: "true", label: "Yes" },
    ],
  },
];

export const LABEL = "text-sm font-semibold text-muted-foreground";
export const VALUE = "leading-relaxed whitespace-pre-line text-foreground";
