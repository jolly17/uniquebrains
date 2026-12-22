import { useState } from "react";
import { Link } from "react-router-dom";

import { useHasOpenDispute, useMyClaim } from "@/apis/professional";
import ClaimDialog from "@/components/ClaimDialog";
import DisputeDialog from "@/components/DisputeDialog";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import { trackEvent } from "@/utils/analytics";

import { type Resource } from "../types";
import { CardEditor } from "./card-editor";

// claim button for people who don't own the card, edit button for the owner
export function ClaimSection({ resource }: { resource: Resource }) {
  const { user } = useAuth();
  const isOwner = !!resource.claimed_by && resource.claimed_by === user?.id;
  const claim = useMyClaim(resource.id, user?.id);
  const openDispute = useHasOpenDispute(resource.id, isOwner);
  const [open, setOpen] = useState(false);
  const [dispute, setDispute] = useState(false);

  if (isOwner) {
    return (
      <div className="mt-6 flex flex-col gap-3">
        {(openDispute.data || resource.edits_frozen) && (
          <Alert>
            <p className="text-sm">
              {openDispute.data && "A dispute is open on this listing while an admin reviews it."}
              {openDispute.data && resource.edits_frozen && " "}
              {resource.edits_frozen && "Listing edits are temporarily frozen."}
            </p>
          </Alert>
        )}
        {!resource.edits_frozen && <CardEditor resource={resource} />}
      </div>
    );
  }
  if (resource.claimed_by) {
    return user ? (
      <div className="mt-6">
        <Button type="button" variant="text" onClick={() => setDispute(true)}>
          Dispute this claim
        </Button>
        {dispute && (
          <DisputeDialog
            resourceId={resource.id}
            resourceName={resource.name}
            userId={user.id}
            onClose={() => setDispute(false)}
          />
        )}
      </div>
    ) : null;
  }

  if (!user) {
    return (
      <p className="mt-6 text-base text-muted-foreground">
        Work here?{" "}
        <Link
          to="/login"
          state={{ from: window.location.pathname }}
          className="font-bold underline"
        >
          Sign in to claim this listing
        </Link>
        .
      </p>
    );
  }

  const status = claim.data?.status;
  if (status === "pending") {
    return (
      <p className="mt-6 text-base text-muted-foreground">Your claim is waiting for review.</p>
    );
  }

  return (
    <div className="mt-6 flex flex-col items-start gap-2">
      {status === "rejected" && (
        <p className="text-base text-muted-foreground">
          Your last claim was not approved{claim.data?.reason ? `: ${claim.data.reason}` : "."}
        </p>
      )}
      <Button
        type="button"
        variant="outline"
        onClick={() => {
          trackEvent("claim_started");
          setOpen(true);
        }}
      >
        Claim this listing
      </Button>
      {open && (
        <ClaimDialog
          resourceId={resource.id}
          resourceName={resource.name}
          userId={user.id}
          onClose={() => setOpen(false)}
        />
      )}
    </div>
  );
}
