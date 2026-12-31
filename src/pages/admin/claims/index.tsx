import { useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";

import {
  useAdminBanner,
  useAdminClaims,
  useAdminCredentials,
  useAdminDisputes,
  useApproveClaim,
  useRejectClaim,
  useReverifyClaim,
  useRevokeClaim,
} from "@/apis/admin";
import {
  useAdminRequests,
  useApproveRequest,
  useRejectRequest,
  useRemoveMember,
} from "@/apis/professional";
import { ErrorBanner, PageHeader, SuccessBanner } from "@/components/admin/AdminUI";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { FormField } from "@/components/common/FormField";
import { DataTable } from "@/components/ui/data-table";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import {
  getProofLink,
  type AdminCredential,
  type CareRequest,
  type Claim,
} from "@/services/professionalService";

import { getAutoJoinColumns, getColumns, getRequestColumns } from "./columns";
import { Disputes, EditLog } from "./extras";

type ClaimAction = { kind: "approve" | "reject" | "revoke" | "reverify"; claim: Claim };
type RequestAction = { kind: "approve" | "reject"; request: CareRequest };

// approved claims that end within a month, or already have
const MONTH = 30 * 24 * 60 * 60 * 1000;
const isDue = (c: Claim) => {
  if (c.status !== "approved") return false;
  const limit = Date.now() + MONTH;
  return [c.verified_until, c.license_expires_at].some((d) => d && new Date(d).getTime() <= limit);
};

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
  reverify: {
    title: "Re-verify this claim?",
    label: "Re-verify",
    busy: "Saving...",
    note: "Check their licence on the registry first. The badge stays for another year.",
  },
} as const;

export default function AdminClaims() {
  const qc = useQueryClient();
  const { data: claimsData, isPending: claimsPending, error: claimsError } = useAdminClaims();
  const { data: requestsData, isPending: requestsPending, error: requestsError } =
    useAdminRequests();
  const { data: credentialsData = [] } = useAdminCredentials();
  const { data: disputesData = [] } = useAdminDisputes();

  const approveClaim = useApproveClaim();
  const rejectClaim = useRejectClaim();
  const revokeClaim = useRevokeClaim();
  const reverifyClaim = useReverifyClaim();
  const approveRequest = useApproveRequest();
  const rejectRequest = useRejectRequest();

  const { error, success, setError, flash, dismiss } = useAdminBanner(
    requestsError || claimsError,
    "Failed to load admin queue",
  );
  const [claimAction, setClaimAction] = useState<ClaimAction | null>(null);
  const [requestAction, setRequestAction] = useState<RequestAction | null>(null);
  const [removeJoin, setRemoveJoin] = useState<CareRequest | null>(null);
  const removeAutoJoin = useRemoveMember(removeJoin?.resource_id ?? "");
  const [why, setWhy] = useState("");
  const [expiry, setExpiry] = useState("");
  const [tab, setTab] = useState<"requests" | "auto-joins" | "disputes" | "claims" | "due">(
    "requests",
  );

  const credentialsByUser = useMemo(() => {
    const map = new Map<string, AdminCredential>();
    for (const c of credentialsData) {
      if (!map.has(c.user_id)) map.set(c.user_id, c);
    }
    return map;
  }, [credentialsData]);

  const askClaim = (kind: ClaimAction["kind"]) => (claim: Claim) => {
    setWhy("");
    setExpiry("");
    setError("");
    setClaimAction({ kind, claim });
  };

  const askRequest = (kind: RequestAction["kind"]) => (request: CareRequest) => {
    setWhy("");
    setError("");
    setRequestAction({ kind, request });
  };

  const openProof = async (claim: Claim) => {
    try {
      window.open(await getProofLink(claim.proof_url!), "_blank", "noopener");
    } catch {
      setError("Could not open the proof file.");
    }
  };

  const confirmClaim = async () => {
    if (!claimAction) return;
    const { kind, claim } = claimAction;
    try {
      if (kind === "approve") await approveClaim.mutateAsync(claim.id);
      if (kind === "reject") await rejectClaim.mutateAsync({ id: claim.id, why });
      if (kind === "revoke") await revokeClaim.mutateAsync({ id: claim.id, why });
      if (kind === "reverify") await reverifyClaim.mutateAsync({ id: claim.id, expiry });
      const done = {
        approve: "approved",
        reject: "rejected",
        revoke: "revoked",
        reverify: "re-verified",
      };
      flash(`Claim ${done[kind]}.`);
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : "Something went wrong. Try again.");
    } finally {
      setClaimAction(null);
    }
  };

  const confirmRequest = async () => {
    if (!requestAction) return;
    const { kind, request } = requestAction;
    try {
      if (kind === "approve") await approveRequest.mutateAsync(request.id);
      if (kind === "reject") await rejectRequest.mutateAsync({ id: request.id, why });
      flash(`Request ${kind === "approve" ? "approved" : "rejected"}.`);
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : "Something went wrong. Try again.");
    } finally {
      setRequestAction(null);
    }
  };

  const requestColumns = getRequestColumns({
    credentialsByUser,
    onApprove: askRequest("approve"),
    onReject: askRequest("reject"),
  });
  const autoJoinColumns = getAutoJoinColumns({
    onRemove: (r) => setRemoveJoin(r),
  });
  const claimColumns = getColumns({
    onApprove: askClaim("approve"),
    onReject: askClaim("reject"),
    onRevoke: askClaim("revoke"),
    onReverify: askClaim("reverify"),
    onProof: openProof,
  });

  const due = (claimsData ?? []).filter(isDue);
  const autoJoins = (requestsData ?? []).filter(
    (r) => r.kind === "join" && r.status === "approved",
  );
  const openDisputesCount = disputesData.filter((d) => d.status === "open").length;
  const copy = claimAction && COPY[claimAction.kind];

  return (
    <div className="mx-auto w-full max-w-page">
      <PageHeader
        title="Professional queue & claims"
        subtitle="Review listing requests, auto-approved joins, credentials, and disputes"
      />

      {success && <SuccessBanner>{success}</SuccessBanner>}
      {error && <ErrorBanner message={error} onDismiss={dismiss} />}

      <Tabs value={tab} onValueChange={(v) => setTab(v as typeof tab)} className="mb-4">
        <TabsList className="flex-wrap">
          <TabsTrigger value="requests">Requests ({(requestsData ?? []).length})</TabsTrigger>
          <TabsTrigger value="auto-joins">Auto-joins ({autoJoins.length})</TabsTrigger>
          <TabsTrigger value="disputes">Disputes ({openDisputesCount})</TabsTrigger>
          <TabsTrigger value="claims">All claims</TabsTrigger>
          <TabsTrigger value="due">Due for recheck ({due.length})</TabsTrigger>
        </TabsList>
      </Tabs>

      {tab === "requests" && (
        <DataTable
          key="requests"
          columns={requestColumns}
          data={requestsData ?? []}
          loading={requestsPending}
          exportFilename="care-requests"
          filters={[
            {
              key: "kind",
              label: "Type",
              options: ["create", "claim", "join"].map((v) => ({ value: v, label: v })),
            },
            {
              key: "status",
              label: "Status",
              options: [
                { value: "pending", label: "Pending" },
                { value: "awaiting_email", label: "Awaiting email" },
                { value: "awaiting_owner", label: "Awaiting owner" },
                { value: "approved", label: "Approved" },
                { value: "rejected", label: "Rejected" },
              ],
            },
          ]}
        />
      )}

      {tab === "auto-joins" && (
        <DataTable
          key="auto-joins"
          columns={autoJoinColumns}
          data={autoJoins}
          loading={requestsPending}
          exportFilename="auto-joins"
        />
      )}

      {tab === "disputes" && <Disputes />}

      {(tab === "claims" || tab === "due") && (
        <DataTable
          key={tab}
          columns={claimColumns}
          data={tab === "due" ? due : (claimsData ?? [])}
          loading={claimsPending}
          exportFilename="claims"
          filters={[
            {
              key: "status",
              label: "Status",
              options: [
                { value: "pending", label: "Pending" },
                { value: "awaiting_email", label: "Awaiting email" },
                { value: "awaiting_owner", label: "Awaiting owner" },
                { value: "approved", label: "Approved" },
                { value: "rejected", label: "Rejected" },
              ],
            },
          ]}
        />
      )}

      <EditLog />

      {requestAction && (
        <ConfirmDialog
          title={
            requestAction.kind === "approve" ? "Approve this request?" : "Reject this request?"
          }
          confirmLabel={requestAction.kind === "approve" ? "Approve" : "Reject"}
          busyLabel={requestAction.kind === "approve" ? "Approving..." : "Rejecting..."}
          busy={approveRequest.isPending || rejectRequest.isPending}
          onCancel={() => setRequestAction(null)}
          onConfirm={confirmRequest}
        >
          <p>
            <strong>
              {requestAction.request.profiles?.first_name}{" "}
              {requestAction.request.profiles?.last_name}
            </strong>{" "}
            ({requestAction.request.kind})
          </p>
          {requestAction.kind === "reject" && (
            <FormField id="request-reason" label="Reason, shown to them">
              <Textarea
                id="request-reason"
                value={why}
                onChange={(e) => setWhy(e.target.value)}
                rows={3}
              />
            </FormField>
          )}
        </ConfirmDialog>
      )}

      {removeJoin && (
        <ConfirmDialog
          title="Remove from team?"
          confirmLabel="Remove"
          busyLabel="Removing..."
          busy={removeAutoJoin.isPending}
          onCancel={() => setRemoveJoin(null)}
          onConfirm={async () => {
            if (!removeJoin.resource_id) return;
            try {
              await removeAutoJoin.mutateAsync(removeJoin.user_id, {
                onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "care-requests"] }),
              });
              flash("Removed from team.");
            } catch (e) {
              setError(e instanceof Error ? e.message : "Failed to remove member.");
            } finally {
              setRemoveJoin(null);
            }
          }}
        >
          <p>
            Remove{" "}
            <strong>
              {removeJoin.profiles?.first_name} {removeJoin.profiles?.last_name}
            </strong>{" "}
            from {removeJoin.care_resources?.name ?? "this listing"}?
          </p>
        </ConfirmDialog>
      )}

      {claimAction && copy && (
        <ConfirmDialog
          title={copy.title}
          confirmLabel={copy.label}
          busyLabel={copy.busy}
          busy={
            approveClaim.isPending ||
            rejectClaim.isPending ||
            revokeClaim.isPending ||
            reverifyClaim.isPending
          }
          onCancel={() => setClaimAction(null)}
          onConfirm={confirmClaim}
        >
          <p>
            <strong>
              {claimAction.claim.profiles?.first_name} {claimAction.claim.profiles?.last_name}
            </strong>{" "}
            as {claimAction.claim.profession} at {claimAction.claim.care_resources?.name}.
          </p>
          <p>{copy.note}</p>
          {claimAction.kind === "reverify" && (
            <FormField id="claim-expiry" label="New licence expiry date (optional)">
              <Input
                id="claim-expiry"
                type="date"
                value={expiry}
                onChange={(e) => setExpiry(e.target.value)}
              />
            </FormField>
          )}
          {(claimAction.kind === "reject" || claimAction.kind === "revoke") && (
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
