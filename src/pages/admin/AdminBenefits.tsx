import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useSearchParams } from "react-router-dom";

import { ADMIN_CARD, ErrorBanner, PageHeader, SuccessBanner } from "@/components/admin/AdminUI";
import { FormField } from "@/components/common/FormField";
import EditModal, { type Field } from "@/components/admin/EditModal";
import type { Row } from "@/components/admin/DataTable";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  BENEFIT_CATEGORIES,
  BENEFIT_COUNTRIES,
  categoryLabel,
  formatChecked,
} from "@/data/benefits";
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

const LABEL = "text-sm font-semibold text-muted-foreground";
const VALUE = "leading-relaxed whitespace-pre-line text-foreground";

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
  const [params, setParams] = useSearchParams();
  const tab = (TABS.find((t) => t.value === params.get("tab"))?.value ?? "pending") as Tab;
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
    setParams({ tab: t }, { replace: true });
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
    <div className="mx-auto w-full max-w-page">
      <PageHeader
        title="Benefits"
        subtitle="Review scraped offers before they go public, and manage the pages we check"
      />

      <Tabs value={tab} onValueChange={(v) => switchTab(v as Tab)} className="mb-6">
        <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
          <TabsList>
            {TABS.map((t) => (
              <TabsTrigger key={t.value} value={t.value} className="px-4">
                {t.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </div>
      </Tabs>

      {success && <SuccessBanner>{success}</SuccessBanner>}
      {error && <ErrorBanner message={error} onDismiss={() => setError("")} />}

      {loading ? (
        <div className="flex flex-col gap-4">
          <p role="status" className="sr-only">
            Loading...
          </p>
          {[0, 1, 2].map((i) => (
            <div key={i} aria-hidden="true" className={cn(ADMIN_CARD, "flex flex-col gap-3 p-4 sm:p-6")}>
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
        <p className="p-12 text-center text-muted-foreground">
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
    <article className={cn(ADMIN_CARD, "flex flex-col gap-4 p-4 sm:p-6")}>
      <div className="flex flex-col items-start justify-between gap-4 md:flex-row">
        <div className="min-w-0">
          <p className="mb-1 text-sm font-semibold break-words text-muted-foreground">
            {[b.company, categoryLabel(b.category), b.country, b.requires_membership && "needs membership"]
              .filter(Boolean)
              .join(", ")}
          </p>
          <h2 className="text-xl font-bold break-words text-foreground">{b.title}</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            <a
              href={b.source_url}
              target="_blank"
              rel="noopener"
              className="break-all text-primary underline underline-offset-2"
            >
              {b.source_url}
            </a>
            {checked && <>. Checked {checked}</>}
          </p>
        </div>
        <div className="flex w-full shrink-0 flex-wrap gap-2 md:w-auto">
          {b.status !== "published" && (
            <Button
              type="button"
              disabled={busy}
              onClick={onApprove}
              size="sm"
              className="max-md:flex-1"
            >
              Approve
            </Button>
          )}
          {b.status !== "rejected" && (
            <Button
              type="button"
              disabled={busy}
              onClick={onReject}
              variant="destructive"
              size="sm"
              className="max-md:flex-1"
            >
              Reject
            </Button>
          )}
          <Button
            type="button"
            disabled={busy}
            onClick={onEdit}
            variant="outline"
            size="sm"
            className="max-md:flex-1"
          >
            Edit
          </Button>
        </div>
      </div>

      {review ? (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-36" />
              <TableHead className={LABEL}>Live now</TableHead>
              <TableHead className={LABEL}>New scrape</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {[{ key: "title" as const, label: "Title" }, ...OFFER_ROWS].map(({ key, label }) => {
              const now = show(b[key]);
              const next = show(b.extracted_json?.[key]);
              return (
                <TableRow key={key} className="align-top">
                  <TableCell className={cn(LABEL, "whitespace-normal")}>{label}</TableCell>
                  <TableCell className={cn(VALUE, "min-w-48 whitespace-pre-line")}>{now}</TableCell>
                  <TableCell
                    className={cn(
                      VALUE,
                      "min-w-48 whitespace-pre-line",
                      now !== next && "bg-secondary font-medium",
                    )}
                  >
                    {next}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      ) : (
        <dl className="grid grid-cols-1 gap-x-4 gap-y-2 md:grid-cols-[140px_1fr]">
          {OFFER_ROWS.map(({ key, label }) => (
            <div key={key} className="contents">
              <dt className={LABEL}>{label}</dt>
              <dd className={cn(VALUE, "break-words max-md:mb-2")}>{show(b[key])}</dd>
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
      <form onSubmit={submit} className={cn(ADMIN_CARD, "flex flex-col gap-4 p-4 sm:p-6")}>
        <h2 className="text-lg font-bold text-foreground">Add source</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField id="src-company" label="Company">
            <Input
              id="src-company"
              required
              value={form.company}
              onChange={(e) => set("company", e.target.value)}
            />
          </FormField>
          <FormField id="src-url" label="Page URL">
            <Input
              id="src-url"
              type="url"
              required
              placeholder="https://"
              value={form.url}
              onChange={(e) => set("url", e.target.value)}
            />
          </FormField>
          <FormField id="src-category" label="Category">
            <Select value={form.category} onValueChange={(v) => set("category", v)}>
              <SelectTrigger id="src-category" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {CATEGORY_OPTIONS.map((o) => (
                  <SelectItem key={o.value} value={o.value}>
                    {o.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FormField>
          <FormField id="src-country" label="Country">
            <Select value={form.country} onValueChange={(v) => set("country", v)}>
              <SelectTrigger id="src-country" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {COUNTRY_OPTIONS.map((o) => (
                  <SelectItem key={o.value} value={o.value}>
                    {o.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FormField>
        </div>
        {formError && <p className="text-sm text-destructive">{formError}</p>}
        <div>
          <Button type="submit" disabled={saving} className="max-sm:w-full">
            {saving ? "Adding..." : "Add source"}
          </Button>
        </div>
      </form>

      {sources.length === 0 ? (
        <p className="p-12 text-center text-muted-foreground">No sources yet.</p>
      ) : (
        <ul className="flex list-none flex-col gap-3 p-0">
          {sources.map((s) => {
            const failing = s.fail_count >= 3;
            return (
              <li
                key={s.id}
                className={cn(
                  ADMIN_CARD,
                  "flex flex-col gap-1 p-4",
                  failing && "border-2 border-destructive",
                )}
              >
                <p className="font-bold break-words text-foreground">
                  {s.company}
                  <span className="font-normal text-muted-foreground">
                    {" "}
                    ({categoryLabel(s.category)}, {s.country}
                    {!s.active && ", inactive"})
                  </span>
                </p>
                <a
                  href={s.url}
                  target="_blank"
                  rel="noopener"
                  className="break-all text-sm text-primary underline underline-offset-2"
                >
                  {s.url}
                </a>
                <p className="text-sm text-muted-foreground">
                  Last checked: {formatChecked(s.last_checked_at) ?? "never"}
                  {s.last_changed_at && <>. Last changed {formatChecked(s.last_changed_at)}</>}
                  {". "}
                  <span
                    className={cn(
                      failing && "rounded-sm bg-destructive/10 px-1.5 font-bold text-destructive",
                    )}
                  >
                    {s.fail_count} {s.fail_count === 1 ? "failure" : "failures"}
                  </span>
                </p>
                {s.last_error && (
                  <p className="text-sm break-words text-destructive">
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
