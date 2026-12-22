import { useState } from "react";
import { ArrowLeft, Info, MailCheck } from "lucide-react";

import { useSendWorkEmailConfirmation, useSubmitRequest } from "@/apis/professional";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { workEmailSchema, type CreatePracticeValues } from "@/schema/professional";
import type { SimilarResource } from "@/services/professionalService";

const FREE_EMAIL_DOMAINS = new Set([
  "gmail.com",
  "googlemail.com",
  "yahoo.com",
  "ymail.com",
  "outlook.com",
  "hotmail.com",
  "live.com",
  "msn.com",
  "icloud.com",
  "me.com",
  "aol.com",
  "proton.me",
  "protonmail.com",
]);

function isFreeEmail(email: string) {
  const domain = email.trim().toLowerCase().split("@")[1];
  return domain ? FREE_EMAIL_DOMAINS.has(domain) : false;
}

export function LinkPracticeStep({
  userId,
  mode,
  selectedResource,
  newPractice,
  onBack,
  onSubmitted,
}: {
  userId: string;
  mode: "claim" | "join" | "create";
  selectedResource: SimilarResource | null;
  newPractice: CreatePracticeValues | null;
  onBack: () => void;
  onSubmitted: (result: { emailSent: boolean }) => void;
}) {
  const [role, setRole] = useState<"owner" | "practitioner">(
    mode === "join" ? "practitioner" : "owner",
  );
  const [workEmail, setWorkEmail] = useState(newPractice?.email ?? "");
  const [note, setNote] = useState("");
  const [emailError, setEmailError] = useState<string | null>(null);

  const submitRequest = useSubmitRequest();
  const sendWorkEmail = useSendWorkEmailConfirmation();

  const practiceName = selectedResource?.name ?? newPractice?.name ?? "your practice";
  const trimmedEmail = workEmail.trim();
  const freeEmail = trimmedEmail.length > 0 && isFreeEmail(trimmedEmail);
  const canSendDomainLink = Boolean(
    selectedResource?.id && trimmedEmail && !freeEmail && workEmailSchema.safeParse({ email: trimmedEmail }).success,
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setEmailError(null);

    if (trimmedEmail) {
      const parsed = workEmailSchema.safeParse({ email: trimmedEmail });
      if (!parsed.success) {
        setEmailError(parsed.error.issues[0]?.message ?? "Enter a valid email");
        return;
      }
    }

    const roleLabel = role === "owner" ? "Owner / Lead" : "Practitioner / Team member";
    const fullMessage = [
      `Role: ${roleLabel}`,
      trimmedEmail ? `Work email: ${trimmedEmail}` : "",
      note.trim(),
    ]
      .filter(Boolean)
      .join(" | ");

    try {
      await submitRequest.mutateAsync({
        userId,
        resourceId: selectedResource?.id ?? null,
        kind: mode,
        practice: mode === "create" ? newPractice ?? undefined : undefined,
        message: fullMessage || undefined,
      });
    } catch {
      return;
    }

    let emailSent = false;
    if (canSendDomainLink && selectedResource?.id) {
      try {
        await sendWorkEmail.mutateAsync({
          resourceId: selectedResource.id,
          email: trimmedEmail,
        });
        emailSent = true;
      } catch {
        // Request is already saved for manual admin review if email delivery fails
        emailSent = false;
      }
    }

    onSubmitted({ emailSent });
  };

  const busy = submitRequest.isPending || sendWorkEmail.isPending;
  const submitError = submitRequest.error;

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div>
        <h2 className="text-xl font-bold">Link to {practiceName}</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Tell us your role at this practice and how we can confirm your connection.
        </p>
      </div>

      <div className="space-y-2">
        <Label>Your role at this practice</Label>
        <ToggleGroup
          type="single"
          variant="outline"
          value={role}
          onValueChange={(v) => v && setRole(v as "owner" | "practitioner")}
          className="w-full sm:w-auto"
        >
          <ToggleGroupItem value="owner" className="flex-1 sm:flex-initial">
            Owner / Lead
          </ToggleGroupItem>
          <ToggleGroupItem value="practitioner" className="flex-1 sm:flex-initial">
            Practitioner / Team member
          </ToggleGroupItem>
        </ToggleGroup>
        <p className="text-xs text-muted-foreground">
          {role === "owner"
            ? "Owners can update listing details and manage team members."
            : "Practitioners appear on the practice team and keep their own verified badge."}
        </p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="work-email">Work email on the practice domain (optional)</Label>
        <Input
          id="work-email"
          type="email"
          placeholder="you@yourpractice.org"
          value={workEmail}
          onChange={(e) => {
            setWorkEmail(e.target.value);
            if (emailError) setEmailError(null);
          }}
        />
        {emailError && <p className="text-sm text-destructive">{emailError}</p>}

        {freeEmail ? (
          <Alert className="border-border bg-muted/40">
            <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <p className="text-sm">
              Free email addresses (like Gmail or Outlook) cannot be auto-verified by domain. Your
              request will go to a <strong>manual admin check</strong> instead.
            </p>
          </Alert>
        ) : (
          <Alert className="border-border bg-muted/40">
            <MailCheck className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <p className="text-sm">
              {selectedResource?.id
                ? "Using an email on your practice domain sends a 24-hour confirmation link for faster verification."
                : "If you use a practice domain email, we can match it against your website during review. No domain email? An admin will verify manually."}
            </p>
          </Alert>
        )}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="link-note">Anything else an admin should know? (optional)</Label>
        <Textarea
          id="link-note"
          rows={3}
          placeholder="e.g. Link to your staff bio page or a quick note for the reviewer"
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
      </div>

      {submitError && (
        <Alert variant="destructive" className="text-sm">
          Could not submit your application. Please try again.
        </Alert>
      )}

      <div className="flex items-center justify-between gap-3 border-t border-border pt-5">
        <Button type="button" variant="text" size="sm" onClick={onBack} disabled={busy}>
          <ArrowLeft className="size-4" aria-hidden="true" />
          Back
        </Button>
        <Button type="submit" size="pill" isLoading={busy}>
          {busy ? "Submitting..." : "Submit application"}
        </Button>
      </div>
    </form>
  );
}
