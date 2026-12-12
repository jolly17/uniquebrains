import { ADMIN_CARD } from "@/components/admin/AdminUI";
import { Button } from "@/components/ui/button";
import { SimpleTable } from "@/components/ui/data-table";
import { categoryLabel, formatChecked } from "@/data/benefits";
import { cn } from "@/lib/utils";
import type { Benefit } from "@/services/benefitsService";

import { diffColumns } from "../columns";
import { LABEL, OFFER_ROWS, VALUE } from "../constants";
import { show } from "../utils";

export function BenefitRow({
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
            {[
              b.company,
              categoryLabel(b.category),
              b.country,
              b.requires_membership && "needs membership",
            ]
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
        <SimpleTable
          columns={diffColumns}
          data={[{ key: "title" as const, label: "Title" }, ...OFFER_ROWS].map(
            ({ key, label }) => ({
              label,
              now: show(b[key]),
              next: show(b.extracted_json?.[key]),
            }),
          )}
          rowClassName="align-top"
        />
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
