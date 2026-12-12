import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";

import { useAdminBanner } from "@/apis/admin";
import {
  useBenefitsByStatus,
  useBenefitSources,
  useReviewBenefit,
  useUpdateBenefit,
} from "@/apis/benefits";
import { ADMIN_CARD, ErrorBanner, PageHeader, SuccessBanner } from "@/components/admin/AdminUI";
import EditModal, { type Row } from "@/components/admin/EditModal";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import type { Benefit } from "@/services/benefitsService";

import { BenefitRow } from "./components/benefit-row";
import { Sources } from "./components/sources";
import { EDIT_FIELDS, TABS } from "./constants";
import type { Tab } from "./types";
import { fromForm, toForm } from "./utils";

export default function AdminBenefits() {
  const [params, setParams] = useSearchParams();
  const tab = (TABS.find((t) => t.value === params.get("tab"))?.value ?? "pending") as Tab;
  const byStatus = useBenefitsByStatus(tab === "sources" ? null : tab);
  const sources = useBenefitSources(tab === "sources");
  const current = tab === "sources" ? sources : byStatus;
  const review = useReviewBenefit();
  const update = useUpdateBenefit();
  const { error, success, setError, flash, dismiss } = useAdminBanner(
    current.error,
    current.error?.message || "Failed to load",
  );
  const [editing, setEditing] = useState<Benefit | null>(null);
  const editForm = useMemo(() => editing && toForm(editing), [editing]);
  const benefits = byStatus.data ?? [];
  const busyId = review.isPending ? review.variables.benefit.id : null;

  const switchTab = (t: Tab) => {
    if (t === tab) return;
    setError("");
    setParams({ tab: t }, { replace: true });
  };

  const act = async (benefit: Benefit, approve: boolean, msg: string) => {
    try {
      await review.mutateAsync({ benefit, approve });
      flash(msg);
    } catch (err) {
      setError((err as Error).message || "Something went wrong");
    }
  };

  const saveEdit = async (form: Row) => {
    if (!editing) return;
    await update.mutateAsync({ id: editing.id, fields: fromForm(form) });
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
      {error && <ErrorBanner message={error} onDismiss={dismiss} />}

      {current.isPending ? (
        <div className="flex flex-col gap-4">
          <p role="status" className="sr-only">
            Loading...
          </p>
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              aria-hidden="true"
              className={cn(ADMIN_CARD, "flex flex-col gap-3 p-4 sm:p-6")}
            >
              <Skeleton className="h-5 w-1/3" />
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-4 w-1/2" />
            </div>
          ))}
        </div>
      ) : tab === "sources" ? (
        <Sources
          sources={sources.data ?? []}
          onAdded={() => flash("Source added. It will be checked on the next scrape run.")}
        />
      ) : benefits.length === 0 ? (
        <p className="p-12 text-center text-muted-foreground">Nothing here right now.</p>
      ) : (
        <div className="flex flex-col gap-4">
          {benefits.map((b) => (
            <BenefitRow
              key={b.id}
              benefit={b}
              busy={busyId === b.id}
              onApprove={() => act(b, true, `Published "${b.title}"`)}
              onReject={() => act(b, false, `Rejected "${b.title}"`)}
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
