import { useState } from "react";
import { Link } from "react-router-dom";

import {
  useAdminCardEdits,
  useAdminClaims,
  useAdminDisputes,
  useResolveDispute,
  useRevokeClaim,
} from "@/apis/admin";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { FormField } from "@/components/common/FormField";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  setEditsFrozen,
  transferOwnership,
  type Dispute,
} from "@/services/professionalService";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

const when = (v: string) =>
  new Date(v).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

const show = (v: unknown) => (v == null || v === "" ? "empty" : JSON.stringify(v));

type Listing = { id: string; name: string; milestone: string } | null | undefined;

const ListingLink = ({ listing }: { listing: Listing }) =>
  listing ? (
    <Link to={`/care/${listing.milestone}/${listing.id}`} className="font-semibold underline">
      {listing.name}
    </Link>
  ) : (
    <span>A removed listing</span>
  );

type DisputeAction =
  | { kind: "dismiss"; dispute: Dispute }
  | { kind: "revoke"; dispute: Dispute }
  | { kind: "transfer"; dispute: Dispute };

export function Disputes() {
  const qc = useQueryClient();
  const { data } = useAdminDisputes();
  const { data: claims = [] } = useAdminClaims();
  const resolve = useResolveDispute();
  const revoke = useRevokeClaim();
  const [frozenIds, setFrozenIds] = useState<Record<string, boolean>>({});
  const [action, setAction] = useState<DisputeAction | null>(null);
  const [note, setNote] = useState("");
  const [newOwnerId, setNewOwnerId] = useState("");

  const freezeMutation = useMutation({
    mutationFn: ({ resourceId, frozen }: { resourceId: string; frozen: boolean }) =>
      setEditsFrozen(resourceId, frozen),
    onSuccess: (_, { resourceId, frozen }) => {
      setFrozenIds((prev) => ({ ...prev, [resourceId]: frozen }));
      qc.invalidateQueries({ queryKey: ["care", "resource", resourceId] });
      toast.success(frozen ? "Listing edits frozen." : "Listing edits unfrozen.");
    },
  });

  const transferMutation = useMutation({
    mutationFn: ({ resourceId, ownerId }: { resourceId: string; ownerId: string }) =>
      transferOwnership(resourceId, ownerId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin"] });
      qc.invalidateQueries({ queryKey: ["care"] });
      toast.success("Ownership transferred.");
    },
  });

  const open = (data ?? []).filter((d) => d.status === "open");

  const confirmAction = async () => {
    if (!action) return;
    const { kind, dispute } = action;
    try {
      if (kind === "dismiss") {
        await resolve.mutateAsync({ id: dispute.id, resolution: note || "Dismissed by admin" });
      } else if (kind === "revoke") {
        const activeClaim = claims.find(
          (c) => c.resource_id === dispute.resource_id && c.status === "approved",
        );
        if (activeClaim) {
          await revoke.mutateAsync({ id: activeClaim.id, why: note || "Revoked after dispute" });
        }
        await resolve.mutateAsync({ id: dispute.id, resolution: note || "Claim revoked" });
      } else if (kind === "transfer") {
        if (!newOwnerId.trim()) return;
        await transferMutation.mutateAsync({
          resourceId: dispute.resource_id,
          ownerId: newOwnerId.trim(),
        });
        await resolve.mutateAsync({
          id: dispute.id,
          resolution: note || `Transferred to ${newOwnerId.trim()}`,
        });
      }
      setAction(null);
      setNote("");
      setNewOwnerId("");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to resolve dispute");
    }
  };

  if (!open.length) {
    return (
      <Card variant="panel" className="p-6 text-center text-muted-foreground">
        No open disputes.
      </Card>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {open.map((d) => {
        const isFrozen = !!frozenIds[d.resource_id];
        return (
          <Card key={d.id} variant="panel" className="p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <ListingLink listing={d.care_resources} />
                <StatusBadge tone="bad">Open dispute</StatusBadge>
                {isFrozen && <StatusBadge tone="info">Edits frozen</StatusBadge>}
              </div>
              <span className="text-xs text-muted-foreground">{when(d.created_at)}</span>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Reported by {d.profiles?.first_name} {d.profiles?.last_name} ({d.profiles?.email})
            </p>
            <p className="my-2 text-sm">{d.message}</p>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={freezeMutation.isPending}
                onClick={() =>
                  freezeMutation.mutate({ resourceId: d.resource_id, frozen: !isFrozen })
                }
              >
                {isFrozen ? "Unfreeze edits" : "Freeze edits"}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => {
                  setNote("");
                  setAction({ kind: "dismiss", dispute: d });
                }}
              >
                Dismiss
              </Button>
              <Button
                type="button"
                size="sm"
                variant="destructive"
                onClick={() => {
                  setNote("");
                  setAction({ kind: "revoke", dispute: d });
                }}
              >
                Revoke
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={() => {
                  setNote("");
                  setNewOwnerId("");
                  setAction({ kind: "transfer", dispute: d });
                }}
              >
                Transfer
              </Button>
            </div>
          </Card>
        );
      })}

      {action && (
        <ConfirmDialog
          title={
            action.kind === "dismiss"
              ? "Dismiss this dispute?"
              : action.kind === "revoke"
                ? "Revoke listing ownership?"
                : "Transfer listing ownership?"
          }
          confirmLabel={
            action.kind === "dismiss"
              ? "Dismiss"
              : action.kind === "revoke"
                ? "Revoke"
                : "Transfer"
          }
          busyLabel="Saving..."
          busy={resolve.isPending || revoke.isPending || transferMutation.isPending}
          onCancel={() => setAction(null)}
          onConfirm={confirmAction}
        >
          {action.kind === "transfer" && (
            <FormField id="new-owner-id" label="New owner user ID">
              <Input
                id="new-owner-id"
                value={newOwnerId}
                onChange={(e) => setNewOwnerId(e.target.value)}
                placeholder="UUID of the new owner"
              />
            </FormField>
          )}
          <FormField id="dispute-note" label="Resolution note (optional)">
            <Textarea
              id="dispute-note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={2}
            />
          </FormField>
        </ConfirmDialog>
      )}
    </div>
  );
}

export function EditLog() {
  const { data } = useAdminCardEdits();
  if (!data?.length) return null;

  return (
    <section className="mt-10">
      <h2 className="mb-3 text-xl font-bold">Claimant edits</h2>
      <ul className="flex flex-col gap-3">
        {data.map((e) => (
          <li key={e.id} className="rounded-2xl border-2 border-edge p-4">
            <p>
              <ListingLink listing={e.care_resources} /> - {e.profiles?.first_name}{" "}
              {e.profiles?.last_name}, {when(e.created_at)}
            </p>
            <ul className="mt-2 text-sm text-muted-foreground">
              {Object.entries(e.changes).map(([field, { from, to }]) => (
                <li key={field}>
                  {field}: {show(from)} to {show(to)}
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </section>
  );
}
