import { useState } from "react";

import {
  useAdminBanner,
  useAdminClaims,
  useApproveClaim,
  useRejectClaim,
  useRevokeClaim,
} from "@/apis/admin";
import { ErrorBanner, PageHeader, SuccessBanner } from "@/components/admin/AdminUI";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { FormField } from "@/components/common/FormField";
import { Textarea } from "@/components/ui/textarea";
import { DataTable } from "@/components/ui/data-table";
import { getProofLink, type Claim } from "@/services/professionalService";

import { getColumns } from "./columns";
import { Disputes, EditLog } from "./extras";

type Action = { kind: "approve" | "reject" | "revoke"; claim: Claim };

const COPY = {
  approve: {
    title: "Approve this claim?",
    label: "Approve",
    busy: "Approving...",
    note: "They become the owner of the listing and get the verified professional badge. The proof file is deleted.",
  },
  reject: {
    title: "Reject this claim?",
    label: "Reject",
    busy: "Rejecting...",
    note: "The proof file is deleted. Tell them why, they can try again.",
  },
  revoke: {
    title: "Revoke this claim?",
    label: "Revoke",
    busy: "Revoking...",
    note: "The listing loses its owner and they lose the badge, unless another approved claim backs it.",
  },
} as const;

export default function AdminClaims() {
  const { data, isPending, error: loadError } = useAdminClaims();
  const approve = useApproveClaim();
  const reject = useRejectClaim();
  const revoke = useRevokeClaim();
  const { error, success, setError, flash, dismiss } = useAdminBanner(
    loadError,
    "Failed to load claims",
  );
  const [action, setAction] = useState<Action | null>(null);
  const [why, setWhy] = useState("");

  const ask = (kind: Action["kind"]) => (claim: Claim) => {
    setWhy("");
    setError("");
    setAction({ kind, claim });
  };

  const openProof = async (claim: Claim) => {
    try {
      window.open(await getProofLink(claim.proof_url!), "_blank", "noopener");
    } catch {
      setError("Could not open the proof file.");
    }
  };

  const confirm = async () => {
    if (!action) return;
    const { kind, claim } = action;
    try {
      if (kind === "approve") await approve.mutateAsync(claim.id);
      if (kind === "reject") await reject.mutateAsync({ id: claim.id, why });
      if (kind === "revoke") await revoke.mutateAsync({ id: claim.id, why });
      flash(
        `Claim ${kind === "approve" ? "approved" : kind === "reject" ? "rejected" : "revoked"}.`,
      );
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : "Something went wrong. Try again.");
    } finally {
      setAction(null);
    }
  };

  const columns = getColumns({
    onApprove: ask("approve"),
    onReject: ask("reject"),
    onRevoke: ask("revoke"),
    onProof: openProof,
  });
  const copy = action && COPY[action.kind];

  return (
    <div className="mx-auto w-full max-w-page">
      <PageHeader
        title="Professional claims"
        subtitle="Review who can own a care listing and carry the verified badge"
      />

      {success && <SuccessBanner>{success}</SuccessBanner>}
      {error && <ErrorBanner message={error} onDismiss={dismiss} />}

      <DataTable
        columns={columns}
        data={data ?? []}
        loading={isPending}
        exportFilename="claims"
        filters={[
          {
            key: "status",
            label: "Status",
            options: ["pending", "approved", "rejected"].map((v) => ({ value: v, label: v })),
          },
        ]}
      />

      <Disputes />
      <EditLog />

      {action && copy && (
        <ConfirmDialog
          title={copy.title}
          confirmLabel={copy.label}
          busyLabel={copy.busy}
          busy={approve.isPending || reject.isPending || revoke.isPending}
          onCancel={() => setAction(null)}
          onConfirm={confirm}
        >
          <p>
            <strong>
              {action.claim.profiles?.first_name} {action.claim.profiles?.last_name}
            </strong>{" "}
            as {action.claim.profession} at {action.claim.care_resources?.name}.
          </p>
          <p>{copy.note}</p>
          {action.kind !== "approve" && (
            <FormField id="claim-reason" label="Reason, shown to them">
              <Textarea
                id="claim-reason"
                value={why}
                onChange={(e) => setWhy(e.target.value)}
                rows={3}
              />
            </FormField>
          )}
        </ConfirmDialog>
      )}
    </div>
  );
}
