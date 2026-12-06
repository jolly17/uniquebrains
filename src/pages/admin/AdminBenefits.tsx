import { useEffect, useMemo, useState, type FormEvent } from "react";

import { ERROR_SCOPED, ErrorBanner, PageHeader, SuccessBanner } from "@/components/admin/AdminUI";
import EditModal, { type Field } from "@/components/admin/EditModal";
import type { Row } from "@/components/admin/DataTable";
import { Skeleton } from "@/components/ui/skeleton";
import {
  BENEFIT_CATEGORIES,
  BENEFIT_COUNTRIES,
  categoryLabel,
  formatChecked,
} from "@/data/benefits";
import {
  BTN_PRIMARY,
  BTN_PRIMARY_OFF,
  CHIP,
  CHIP_ON,
  FIELD,
  FORM_LABEL,
  PANEL,
} from "@/lib/styles";
import { cn } from "@/lib/utils";
import {
  addSource,
  approveBenefit,
  getBenefitsByStatus,
  getSources,
  rejectBenefit,
  updateBenefit,
  type Benefit,
  type BenefitFields,
  type BenefitSource,
  type BenefitStatus,
} from "@/services/benefitsService";

type Tab = BenefitStatus | "sources";

const TABS: { value: Tab; label: string }[] = [
  { value: "pending", label: "Pending" },
  { value: "needs_review", label: "Needs review" },
  { value: "published", label: "Published" },
  { value: "rejected", label: "Rejected" },
  { value: "sources", label: "Sources" },
];

const OFFER_ROWS: { key: keyof BenefitFields; label: string }[] = [
  { key: "discount_text", label: "Discount" },
  { key: "summary", label: "Summary" },
  { key: "eligibility", label: "Who can get it" },
  { key: "proof_required", label: "Proof accepted" },
  { key: "how_to_claim", label: "How to claim" },
  { key: "region", label: "Region" },
];

const CATEGORY_OPTIONS = BENEFIT_CATEGORIES.map((c) => ({ value: c.value, label: c.label }));
const COUNTRY_OPTIONS = BENEFIT_COUNTRIES.map((c) => ({ value: c.code, label: c.name }));

const EDIT_FIELDS: Field[] = [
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

const ACTION =
  "cursor-pointer rounded-md border-none px-4 py-2 text-[0.9rem] font-semibold whitespace-nowrap transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-50 max-md:min-h-11 max-md:flex-1";
const LABEL = "m-0 text-[0.8rem] font-bold tracking-wide text-(--text-secondary) uppercase";
const VALUE = "m-0 text-[0.95rem] leading-[1.6] text-(--text-primary) whitespace-pre-line";
const INPUT = cn(FIELD, "px-4 py-3 text-[15px]");

const show = (v: unknown) =>
  Array.isArray(v) ? v.join("\n") || "—" : v == null || v === "" ? "—" : String(v);

const toForm = (b: Benefit): Row => ({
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

const blankToNull = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : null);

const fromForm = (f: Row) => ({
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

export default function AdminBenefits() {
  const [tab, setTab] = useState<Tab>("pending");
  const [benefits, setBenefits] = useState<Benefit[]>([]);
  const [sources, setSources] = useState<BenefitSource[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [editing, setEditing] = useState<Benefit | null>(null);
  const editForm = useMemo(() => editing && toForm(editing), [editing]);

  const flash = (msg: string) => {
    setSuccess(msg);
    setError("");
    setTimeout(() => setSuccess(""), 3000);
  };

  useEffect(() => {
    let live = true;
    const load =
      tab === "sources"
        ? getSources().then((d) => live && setSources(d))
        : getBenefitsByStatus(tab).then((d) => live && setBenefits(d));
    load
      .catch((err: Error) => live && setError(err.message || "Failed to load"))
      .finally(() => live && setLoading(false));
    return () => {
      live = false;
    };
  }, [tab]);

  const switchTab = (t: Tab) => {
    if (t === tab) return;
    setLoading(true);
    setError("");
    setTab(t);
  };

  const act = async (b: Benefit, run: () => Promise<unknown>, msg: string) => {
    setBusyId(b.id);
    try {
      await run();
      setBenefits((bs) => bs.filter((x) => x.id !== b.id));
      flash(msg);
    } catch (err) {
      setError((err as Error).message || "Something went wrong");
    } finally {
      setBusyId(null);
    }
  };

  const saveEdit = async (form: Row) => {
    if (!editing) return;
    const updated = await updateBenefit(editing.id, fromForm(form));
    setBenefits((bs) => bs.map((x) => (x.id === updated.id ? updated : x)));
    setEditing(null);
    flash("Offer saved");
  };

  return (
    <div className="p-8">
      <PageHeader
        title="Benefits"
        subtitle="Review scraped offers before they go public, and manage the pages we check"
      />

      <div role="tablist" aria-label="Benefit status" className="mb-6 flex flex-wrap gap-3">
        {TABS.map((t) => (
          <button
            key={t.value}
            type="button"
            role="tab"
            aria-selected={tab === t.value}
            onClick={() => switchTab(t.value)}
            className={cn(CHIP, tab === t.value && CHIP_ON)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {success && <SuccessBanner>{success}</SuccessBanner>}
      {error && (
        <ErrorBanner message={error} onDismiss={() => setError("")} className={ERROR_SCOPED} />
      )}

      {loading ? (
        <div className="flex flex-col gap-4">
          <p role="status" className="sr-only">
            Loading...
          </p>
          {[0, 1, 2].map((i) => (
            <div key={i} aria-hidden="true" className={cn(PANEL, "flex flex-col gap-3")}>
              <Skeleton className="h-5 w-1/3" />
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-4 w-1/2" />
            </div>
          ))}
        </div>
      ) : tab === "sources" ? (
        <Sources
          sources={sources}
          onAdded={(s) => {
            setSources((ss) => [...ss, s].sort((a, b) => a.company.localeCompare(b.company)));
            flash("Source added. It will be checked on the next scrape run.");
          }}
        />
      ) : benefits.length === 0 ? (
        <p className="p-12 text-center text-[1.05rem] text-(--text-secondary)">
          Nothing here right now.
        </p>
      ) : (
        <div className="flex flex-col gap-4">
          {benefits.map((b) => (
            <BenefitRow
              key={b.id}
              benefit={b}
              busy={busyId === b.id}
              onApprove={() => act(b, () => approveBenefit(b), `Published "${b.title}"`)}
              onReject={() => act(b, () => rejectBenefit(b.id), `Rejected "${b.title}"`)}
              onEdit={() => setEditing(b)}
            />
          ))}
        </div>
      )}

      <EditModal
        isOpen={!!editing}
        onClose={() => setEditing(null)}
        onSave={saveEdit}
        title="Edit offer"
        fields={EDIT_FIELDS}
        initialData={editForm}
      />
    </div>
  );
}

function BenefitRow({
  benefit: b,
  busy,
  onApprove,
  onReject,
  onEdit,
}: {
  benefit: Benefit;
  busy: boolean;
  onApprove: () => void;
  onReject: () => void;
  onEdit: () => void;
}) {
  const review = b.status === "needs_review" && b.extracted_json;
  const checked = formatChecked(b.verified_at);

  return (
    <article className={cn(PANEL, "flex flex-col gap-4")}>
      <div className="flex items-start justify-between gap-4 max-md:flex-col">
        <div>
          <p className="m-0 mb-1 text-[0.9rem] font-semibold text-(--text-secondary)">
            {b.company} · {categoryLabel(b.category)} · {b.country}
            {b.requires_membership && " · needs membership"}
          </p>
          <h2 className="m-0 text-[1.25rem]! font-bold text-(--text-primary)">{b.title}</h2>
          <p className="m-0 mt-1 text-[0.875rem] text-(--text-secondary)">
            <a
              href={b.source_url}
              target="_blank"
              rel="noopener"
              className="break-all text-(--primary-color) underline underline-offset-2"
            >
              {b.source_url}
            </a>
            {checked && <> · checked {checked}</>}
          </p>
        </div>
        <div className="flex shrink-0 gap-2 max-md:w-full">
          {b.status !== "published" && (
            <button
              type="button"
              disabled={busy}
              onClick={onApprove}
              className={cn(ACTION, "bg-[#15803d] text-white hover:bg-[#166534]")}
            >
              Approve
            </button>
          )}
          {b.status !== "rejected" && (
            <button
              type="button"
              disabled={busy}
              onClick={onReject}
              className={cn(ACTION, "bg-[#fee2e2] text-[#991b1b] hover:bg-[#fecaca]")}
            >
              Reject
            </button>
          )}
          <button
            type="button"
            disabled={busy}
            onClick={onEdit}
            className={cn(
              ACTION,
              "bg-[light-dark(#e5e7eb,#374151)] text-(--text-primary) hover:bg-[light-dark(#d1d5db,#4b5563)]",
            )}
          >
            Edit
          </button>
        </div>
      </div>

      {review ? (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr>
                <th className={cn(LABEL, "w-[140px] p-2")} />
                <th className={cn(LABEL, "p-2")}>Live now</th>
                <th className={cn(LABEL, "p-2")}>New scrape</th>
              </tr>
            </thead>
            <tbody>
              {[{ key: "title" as const, label: "Title" }, ...OFFER_ROWS].map(({ key, label }) => {
                const now = show(b[key]);
                const next = show(b.extracted_json?.[key]);
                return (
                  <tr key={key} className="border-t border-(--border-color) align-top">
                    <th scope="row" className={cn(LABEL, "p-2")}>
                      {label}
                    </th>
                    <td className={cn(VALUE, "p-2")}>{now}</td>
                    <td
                      className={cn(
                        VALUE,
                        "p-2",
                        now !== next && "bg-[light-dark(#fef3c7,rgb(251_191_36/0.14))] font-medium",
                      )}
                    >
                      {next}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <dl className="m-0 grid grid-cols-[140px_1fr] gap-x-4 gap-y-2 max-md:grid-cols-1">
          {OFFER_ROWS.map(({ key, label }) => (
            <div key={key} className="contents">
              <dt className={LABEL}>{label}</dt>
              <dd className={cn(VALUE, "m-0 max-md:mb-2")}>{show(b[key])}</dd>
            </div>
          ))}
        </dl>
      )}
    </article>
  );
}

function Sources({
  sources,
  onAdded,
}: {
  sources: BenefitSource[];
  onAdded: (s: BenefitSource) => void;
}) {
  const [form, setForm] = useState({
    company: "",
    url: "",
    category: BENEFIT_CATEGORIES[0].value,
    country: "GB",
  });
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  const set = (key: keyof typeof form, value: string) => setForm((f) => ({ ...f, [key]: value }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFormError("");
    try {
      onAdded(await addSource({ ...form, company: form.company.trim(), url: form.url.trim() }));
      setForm((f) => ({ ...f, company: "", url: "" }));
    } catch (err) {
      setFormError((err as Error).message || "Couldn't add that source");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <form onSubmit={submit} className={cn(PANEL, "flex flex-col gap-4")}>
        <h2 className="m-0 text-[1.15rem]! font-bold text-(--text-primary)">Add source</h2>
        <div className="grid grid-cols-2 gap-4 max-md:grid-cols-1">
          <div>
            <label htmlFor="src-company" className={FORM_LABEL}>
              Company
            </label>
            <input
              id="src-company"
              required
              value={form.company}
              onChange={(e) => set("company", e.target.value)}
              className={INPUT}
            />
          </div>
          <div>
            <label htmlFor="src-url" className={FORM_LABEL}>
              Page URL
            </label>
            <input
              id="src-url"
              type="url"
              required
              placeholder="https://"
              value={form.url}
              onChange={(e) => set("url", e.target.value)}
              className={INPUT}
            />
          </div>
          <div>
            <label htmlFor="src-category" className={FORM_LABEL}>
              Category
            </label>
            <select
              id="src-category"
              value={form.category}
              onChange={(e) => set("category", e.target.value)}
              className={INPUT}
            >
              {CATEGORY_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="src-country" className={FORM_LABEL}>
              Country
            </label>
            <select
              id="src-country"
              value={form.country}
              onChange={(e) => set("country", e.target.value)}
              className={INPUT}
            >
              {COUNTRY_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
        </div>
        {formError && <p className="m-0 text-[0.95rem] text-[#b91c1c]">{formError}</p>}
        <div>
          <button type="submit" disabled={saving} className={cn(BTN_PRIMARY, BTN_PRIMARY_OFF)}>
            {saving ? "Adding..." : "Add source"}
          </button>
        </div>
      </form>

      {sources.length === 0 ? (
        <p className="p-12 text-center text-(--text-secondary)">No sources yet.</p>
      ) : (
        <ul className="m-0 flex list-none flex-col gap-3 p-0">
          {sources.map((s) => {
            const failing = s.fail_count >= 3;
            return (
              <li
                key={s.id}
                className={cn(
                  PANEL,
                  "flex flex-col gap-1",
                  failing && "border-2 border-[#dc2626] dark:border-[#f87171]",
                )}
              >
                <p className="m-0 font-bold text-(--text-primary)">
                  {s.company}
                  <span className="font-normal text-(--text-secondary)">
                    {" "}
                    · {categoryLabel(s.category)} · {s.country}
                    {!s.active && " · inactive"}
                  </span>
                </p>
                <a
                  href={s.url}
                  target="_blank"
                  rel="noopener"
                  className="text-[0.9rem] break-all text-(--primary-color) underline underline-offset-2"
                >
                  {s.url}
                </a>
                <p className="m-0 text-[0.9rem] text-(--text-secondary)">
                  Last checked: {formatChecked(s.last_checked_at) ?? "never"}
                  {s.last_changed_at && <> · last changed {formatChecked(s.last_changed_at)}</>}
                  {" · "}
                  <span
                    className={cn(
                      failing && "rounded-sm bg-[#fee2e2] px-1.5 font-bold text-[#991b1b]",
                    )}
                  >
                    {s.fail_count} {s.fail_count === 1 ? "failure" : "failures"}
                  </span>
                </p>
                {s.last_error && (
                  <p className="m-0 text-[0.9rem] text-[light-dark(#b91c1c,#fca5a5)]">
                    Last error: {s.last_error}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
