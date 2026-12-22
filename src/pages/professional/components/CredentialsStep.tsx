import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, CheckCircle2 } from "lucide-react";
import { useForm } from "react-hook-form";

import { useMyCredentials, useSubmitCredential } from "@/apis/professional";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { credentialSchema, PROOF_TYPES, type CredentialValues } from "@/schema/professional";

export function CredentialsStep({
  userId,
  organizationName,
  onBack,
  onComplete,
}: {
  userId: string;
  organizationName?: string;
  onBack: () => void;
  onComplete: () => void;
}) {
  const { data: credentials = [], isLoading } = useMyCredentials(userId);
  const submitCredential = useSubmitCredential(userId);
  const [showFormOverride, setShowFormOverride] = useState(false);

  const activeVerified = credentials.find(
    (c) =>
      c.status === "approved" && (!c.verified_until || new Date(c.verified_until) > new Date()),
  );

  const form = useForm<CredentialValues>({
    resolver: zodResolver(credentialSchema),
    defaultValues: {
      country: "",
      regulator: "",
      profession: "",
      organization: organizationName ?? "",
      license: "",
      licenseExpiresAt: "",
      proofLink: "",
      proofFile: undefined,
      notes: "",
    },
  });

  const onSubmit = form.handleSubmit((values) => {
    const meta = [
      values.country?.trim() ? `Country: ${values.country.trim()}` : "",
      values.regulator?.trim() ? `Regulator: ${values.regulator.trim()}` : "",
    ]
      .filter(Boolean)
      .join(" | ");

    const combinedNotes = [meta, values.notes?.trim()].filter(Boolean).join("\n");

    submitCredential.mutate(
      {
        ...values,
        organization: values.organization || organizationName || "",
        notes: combinedNotes || undefined,
      },
      { onSuccess: onComplete },
    );
  });

  if (isLoading) {
    return (
      <div className="py-10 text-center text-sm text-muted-foreground">
        Checking your verification status...
      </div>
    );
  }

  if (activeVerified && !showFormOverride) {
    const validUntil = activeVerified.verified_until
      ? new Date(activeVerified.verified_until).toLocaleDateString(undefined, {
          year: "numeric",
          month: "short",
          day: "numeric",
        })
      : null;

    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-xl font-bold">Credentials already verified</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            You already have an active verified credential on file, so we skipped this step.
          </p>
        </div>

        <Alert className="border-success/50 bg-success/10">
          <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" aria-hidden="true" />
          <div className="space-y-1">
            <p className="text-sm font-bold text-foreground">
              {activeVerified.profession} · Licence {activeVerified.license_number}
            </p>
            <p className="text-sm text-muted-foreground">
              {validUntil
                ? `Valid until ${validUntil}. You only need to re-verify once a year.`
                : "Your credential is currently active."}
            </p>
          </div>
        </Alert>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
          <div className="flex items-center gap-4">
            <Button type="button" variant="text" size="sm" onClick={onBack}>
              <ArrowLeft className="size-4" aria-hidden="true" />
              Back
            </Button>
            <Button
              type="button"
              variant="text"
              size="sm"
              onClick={() => setShowFormOverride(true)}
            >
              Update credentials instead
            </Button>
          </div>
          <Button type="button" size="pill" onClick={onComplete}>
            Continue
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold">Your professional credentials</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          An admin checks your licence before awarding the Verified professional badge. Rechecked
          once a year.
        </p>
      </div>

      <Form {...form}>
        <form onSubmit={onSubmit} className="space-y-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField
              control={form.control}
              name="country"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Country of registration</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g. United States, India, UK" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="regulator"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Regulator or licensing board</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g. ASHA, RCI, HCPC, BACB" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="profession"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Profession (shown on badge)</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g. Speech-Language Pathologist" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="license"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Licence or registration number</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g. SLP-123456" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="licenseExpiresAt"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Licence expiry date (optional)</FormLabel>
                  <FormControl>
                    <Input type="date" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="proofLink"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Public registry URL (optional)</FormLabel>
                  <FormControl>
                    <Input type="url" placeholder="https://registry.example.org/..." {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="proofFile"
              render={({ field }) => (
                <FormItem className="sm:col-span-2">
                  <FormLabel>Or upload certificate (optional, PDF/image ≤ 5 MB)</FormLabel>
                  <FormControl>
                    <Input
                      name={field.name}
                      ref={field.ref}
                      onBlur={field.onBlur}
                      type="file"
                      accept={PROOF_TYPES.join(",")}
                      onChange={(e) => field.onChange(e.target.files?.[0])}
                    />
                  </FormControl>
                  <p className="text-xs text-muted-foreground">
                    Only UniqueBrains admins can view this file, and it is deleted after review.
                  </p>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          {submitCredential.error && (
            <Alert variant="destructive" className="text-sm">
              Could not save your credentials. Please try again.
            </Alert>
          )}

          <div className="flex items-center justify-between gap-3 border-t border-border pt-5">
            <Button type="button" variant="text" size="sm" onClick={onBack}>
              <ArrowLeft className="size-4" aria-hidden="true" />
              Back
            </Button>
            <Button type="submit" size="pill" isLoading={submitCredential.isPending}>
              {submitCredential.isPending ? "Saving..." : "Save & continue"}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}
