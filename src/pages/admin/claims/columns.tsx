import type { ColumnDef } from "@tanstack/react-table";
import { Link } from "react-router-dom";

import { StatusBadge, type Tone } from "@/components/common/StatusBadge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { AdminCredential, CareRequest, Claim } from "@/services/professionalService";

const TONE: Record<CareRequest["status"], Tone> = {
  awaiting_email: "neutral",
  awaiting_owner: "neutral",
  pending: "info",
  approved: "good",
  rejected: "bad",
};

const STATUS_LABEL: Record<CareRequest["status"], string> = {
  awaiting_email: "Awaiting email",
  awaiting_owner: "Awaiting owner",
  pending: "pending",
  approved: "approved",
  rejected: "rejected",
};

const KIND_LABEL: Record<CareRequest["kind"], string> = {
  create: "Create",
  claim: "Claim",
  join: "Join",
};

const when = (v: string) =>
  new Date(v).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

type ClaimHandlers = {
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
}: ClaimHandlers): ColumnDef<Claim>[] {
  return [
    {
      id: "person",
      header: "Person",
      accessorFn: (r) => `${r.profiles?.first_name ?? ""} ${r.profiles?.last_name ?? ""}`.trim(),
      cell: ({ row: { original: r } }) => (
        <div className="flex flex-col gap-1">
          <Link
            to={`/instructor/${r.user_id}`}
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
          <StatusBadge tone={TONE[r.status as CareRequest["status"]] ?? "info"}>
            {STATUS_LABEL[r.status as CareRequest["status"]] ?? r.status}
          </StatusBadge>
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

export function getRequestColumns({
  credentialsByUser,
  onApprove,
  onReject,
}: {
  credentialsByUser: Map<string, AdminCredential>;
  onApprove: (row: CareRequest) => void;
  onReject: (row: CareRequest) => void;
}): ColumnDef<CareRequest>[] {
  return [
    {
      id: "person",
      header: "Person",
      accessorFn: (r) => `${r.profiles?.first_name ?? ""} ${r.profiles?.last_name ?? ""}`.trim(),
      cell: ({ row: { original: r } }) => (
        <div className="flex flex-col gap-0.5">
          <Link
            to={`/instructor/${r.user_id}`}
            className="font-semibold underline underline-offset-4"
          >
            {r.profiles?.first_name} {r.profiles?.last_name}
          </Link>
          <span className="text-xs text-muted-foreground">{r.profiles?.email}</span>
        </div>
      ),
    },
    {
      accessorKey: "kind",
      header: "Request type",
      cell: ({ row: { original: r } }) => (
        <Badge variant="outline">{KIND_LABEL[r.kind]}</Badge>
      ),
    },
    {
      id: "listing",
      header: "Listing",
      accessorFn: (r) =>
        r.care_resources?.name ?? (typeof r.payload?.name === "string" ? r.payload.name : ""),
      cell: ({ row: { original: r } }) => {
        if (r.care_resources) {
          return (
            <Link
              to={`/care/${r.care_resources.milestone}/${r.care_resources.id}`}
              className="underline underline-offset-4"
            >
              {r.care_resources.name}
            </Link>
          );
        }
        const draftName = typeof r.payload?.name === "string" ? r.payload.name : "-";
        return <span>{draftName}</span>;
      },
    },
    {
      id: "checks",
      header: "Credential & email",
      cell: ({ row: { original: r } }) => {
        const cred = credentialsByUser.get(r.user_id);
        const workEmail =
          typeof r.payload?.email === "string" ? r.payload.email : r.profiles?.email;
        return (
          <div className="flex flex-col gap-1 text-xs">
            <div className="flex items-center gap-1.5">
              <span>Cred:</span>
              {cred ? (
                <StatusBadge
                  tone={
                    cred.status === "approved"
                      ? "good"
                      : cred.status === "pending"
                        ? "info"
                        : "bad"
                  }
                >
                  {cred.status}
                </StatusBadge>
              ) : (
                <span className="text-muted-foreground">None</span>
              )}
            </div>
            {workEmail && <span className="text-muted-foreground">{workEmail}</span>}
          </div>
        );
      },
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row: { original: r } }) => (
        <div className="flex flex-col gap-1">
          <StatusBadge tone={TONE[r.status as CareRequest["status"]] ?? "info"}>
            {STATUS_LABEL[r.status as CareRequest["status"]] ?? r.status}
          </StatusBadge>
          {r.reason && <span className="text-xs text-muted-foreground">{r.reason}</span>}
        </div>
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
      cell: ({ row: { original: r } }) =>
        ["pending", "awaiting_email", "awaiting_owner"].includes(r.status) ? (
          <div className="flex flex-wrap gap-2">
            <Button type="button" size="sm" onClick={() => onApprove(r)}>
              Approve
            </Button>
            <Button type="button" variant="destructive" size="sm" onClick={() => onReject(r)}>
              Reject
            </Button>
          </div>
        ) : (
          "-"
        ),
    },
  ];
}

export function getAutoJoinColumns({
  onRemove,
}: {
  onRemove: (row: CareRequest) => void;
}): ColumnDef<CareRequest>[] {
  return [
    {
      id: "person",
      header: "Practitioner",
      accessorFn: (r) => `${r.profiles?.first_name ?? ""} ${r.profiles?.last_name ?? ""}`.trim(),
      cell: ({ row: { original: r } }) => (
        <div className="flex flex-col gap-0.5">
          <Link
            to={`/instructor/${r.user_id}`}
            className="font-semibold underline underline-offset-4"
          >
            {r.profiles?.first_name} {r.profiles?.last_name}
          </Link>
          <span className="text-xs text-muted-foreground">{r.profiles?.email}</span>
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
    {
      accessorKey: "created_at",
      header: "Joined",
      cell: ({ row }) => when(row.original.created_at),
    },
    {
      id: "actions",
      header: "Actions",
      enableSorting: false,
      cell: ({ row: { original: r } }) =>
        r.resource_id ? (
          <Button type="button" variant="destructive" size="sm" onClick={() => onRemove(r)}>
            Remove from team
          </Button>
        ) : null,
    },
  ];
}
