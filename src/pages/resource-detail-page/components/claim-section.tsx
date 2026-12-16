import { useState } from "react";
import { Link } from "react-router-dom";

import { useMyClaim } from "@/apis/professional";
import ClaimDialog from "@/components/ClaimDialog";
import DisputeDialog from "@/components/DisputeDialog";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import { trackEvent } from "@/utils/analytics";

import { type Resource } from "../types";
import { CardEditor } from "./card-editor";

// claim button for people who don't own the card, edit button for the owner
export function ClaimSection({ resource }: { resource: Resource }) {
  const { user } = useAuth();
  const claim = useMyClaim(resource.id, user?.id);
  const [open, setOpen] = useState(false);
  const [dispute, setDispute] = useState(false);

  if (resource.claimed_by && resource.claimed_by === user?.id) {
    return <CardEditor resource={resource} />;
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
