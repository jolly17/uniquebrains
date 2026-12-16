import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";

import { useSubmitClaim } from "@/apis/professional";
import { FormDialog } from "@/components/common/FormDialog";
import { Alert } from "@/components/ui/alert";
import { Input } from "@/components/ui/input";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { claimSchema, PROOF_TYPES, type ClaimValues } from "@/schema/professional";

const EMPTY: ClaimValues = {
  profession: "",
  organization: "",
  contact: "",
  license: "",
  licenseExpiresAt: "",
  proofLink: "",
  proofFile: undefined,
};

const FIELDS: {
  name: keyof Omit<ClaimValues, "proofFile">;
  label: string;
  hint?: string;
  type?: string;
}[] = [
  {
    name: "profession",
    label: "Your profession",
    hint: "Shown on your badge, for example Speech-Language Pathologist",
  },
  { name: "organization", label: "Organization or practice" },
  { name: "contact", label: "Work email or website" },
  { name: "license", label: "License or registration number" },
  { name: "licenseExpiresAt", label: "Licence expiry date (optional)", type: "date" },
  { name: "proofLink", label: "Link to a public registry page (optional)" },
];

export default function ClaimDialog({
  resourceId,
  resourceName,
  userId,
  onClose,
}: {
  resourceId: string;
  resourceName: string;
  userId: string;
  onClose: () => void;
}) {
  const form = useForm<ClaimValues>({ resolver: zodResolver(claimSchema), defaultValues: EMPTY });
  const claim = useSubmitClaim(resourceId, userId);

  const submit = form.handleSubmit((values) => claim.mutate(values, { onSuccess: onClose }));

  return (
    <FormDialog
      title="Claim this listing"
      description={`Tell us how you are connected to ${resourceName}. An admin reviews every claim.`}
      submitLabel="Send claim"
      busyLabel="Sending..."
      busy={claim.isPending}
      onClose={onClose}
      onSubmit={submit}
    >
      <Form {...form}>
        {FIELDS.map(({ name, label, hint, type }) => (
          <FormField
            key={name}
            control={form.control}
            name={name}
            render={({ field }) => (
              <FormItem>
                <FormLabel>{label}</FormLabel>
                <FormControl>
                  <Input type={type} {...field} />
                </FormControl>
                {hint && <p className="text-sm text-muted-foreground">{hint}</p>}
                <FormMessage />
              </FormItem>
            )}
          />
        ))}
        <FormField
          control={form.control}
          name="proofFile"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Or upload proof (optional)</FormLabel>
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
              <p className="text-sm text-muted-foreground">
                Only admins can see it, and it is deleted once we have reviewed your claim. Claims
                are rechecked every year.
              </p>
              <FormMessage />
            </FormItem>
          )}
        />
        {claim.error && (
          <Alert variant="destructive" className="p-3 text-sm">
            Could not send your claim. Try again.
          </Alert>
        )}
      </Form>
    </FormDialog>
  );
}
