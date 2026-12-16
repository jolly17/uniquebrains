import type { ColumnDef } from "@tanstack/react-table";
import { Link } from "react-router-dom";

import { StatusBadge, type Tone } from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";
import type { Claim } from "@/services/professionalService";

const TONE: Record<Claim["status"], Tone> = {
  pending: "info",
  approved: "good",
  rejected: "bad",
};

const when = (v: string) =>
  new Date(v).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

type Handlers = {
  onApprove: (row: Claim) => void;
  onReject: (row: Claim) => void;
  onRevoke: (row: Claim) => void;
  onReverify: (row: Claim) => void;
  onProof: (row: Claim) => void;
};

export function getColumns({
  onApprove,
  onReject,
  onRevoke,
  onReverify,
  onProof,
}: Handlers): ColumnDef<Claim>[] {
  return [
    {
      id: "person",
      header: "Person",
      accessorFn: (r) => `${r.profiles?.first_name ?? ""} ${r.profiles?.last_name ?? ""}`.trim(),
      cell: ({ row: { original: r } }) => (
        <div className="flex flex-col gap-1">
          <Link
            to={`/professional/${r.user_id}`}
            className="font-semibold underline underline-offset-4"
          >
            {r.profiles?.first_name} {r.profiles?.last_name}
          </Link>
          <span className="text-sm text-muted-foreground">{r.profiles?.email}</span>
        </div>
      ),
    },
    {
      id: "listing",
      header: "Listing",
      accessorFn: (r) => r.care_resources?.name ?? "",
      cell: ({ row: { original: r } }) =>
        r.care_resources ? (
          <Link
            to={`/care/${r.care_resources.milestone}/${r.care_resources.id}`}
            className="underline underline-offset-4"
          >
            {r.care_resources.name}
          </Link>
        ) : (
          "-"
        ),
    },
    { accessorKey: "profession", header: "Profession" },
    { accessorKey: "organization", header: "Organization" },
    { accessorKey: "work_email_or_website", header: "Work email or site" },
    { accessorKey: "license_number", header: "License" },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row: { original: r } }) => (
        <div className="flex flex-col gap-1">
          <StatusBadge tone={TONE[r.status]}>{r.status}</StatusBadge>
          {r.reason && <span className="text-sm text-muted-foreground">{r.reason}</span>}
        </div>
      ),
    },
    {
      accessorKey: "verified_until",
      header: "Verified until",
      cell: ({ row: { original: r } }) =>
        r.status === "approved" && r.verified_until ? (
          <div className="flex flex-col gap-1">
            <span>{when(r.verified_until)}</span>
            {r.license_expires_at && (
              <span className="text-sm text-muted-foreground">
                Licence ends {when(r.license_expires_at)}
              </span>
            )}
          </div>
        ) : (
          "-"
        ),
    },
    {
      accessorKey: "created_at",
      header: "Sent",
      cell: ({ row }) => when(row.original.created_at),
    },
    {
      id: "actions",
      header: "Actions",
      enableSorting: false,
      cell: ({ row: { original: r } }) => (
        <div className="flex flex-wrap gap-2">
          {r.proof_url && (
            <Button type="button" variant="outline" size="sm" onClick={() => onProof(r)}>
              Proof
            </Button>
          )}
          {r.status === "pending" && (
            <>
              <Button type="button" size="sm" onClick={() => onApprove(r)}>
                Approve
              </Button>
              <Button type="button" variant="destructive" size="sm" onClick={() => onReject(r)}>
                Reject
              </Button>
            </>
          )}
          {r.status === "approved" && (
            <>
              <Button type="button" size="sm" onClick={() => onReverify(r)}>
                Re-verify
              </Button>
              <Button type="button" variant="destructive" size="sm" onClick={() => onRevoke(r)}>
                Revoke
              </Button>
            </>
          )}
        </div>
      ),
    },
  ];
}
