import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { useUpdateCard } from "@/apis/professional";
import { FormDialog } from "@/components/common/FormDialog";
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
import { Textarea } from "@/components/ui/textarea";
import { cardSchema, type CardValues } from "@/schema/professional";

import { type Resource } from "../types";

const FIELDS: { name: keyof CardValues; label: string; area?: boolean; hint?: string }[] = [
  { name: "phone", label: "Phone" },
  { name: "email", label: "Email" },
  { name: "website", label: "Website" },
  { name: "hours", label: "Opening hours", area: true },
  { name: "services", label: "Services", hint: "Separate with commas" },
  { name: "description", label: "Description", area: true },
];

// the owner edits these only, the database refuses the rest
export function CardEditor({ resource }: { resource: Resource }) {
  const [open, setOpen] = useState(false);
  const update = useUpdateCard(resource.id);
  const form = useForm<CardValues>({
    resolver: zodResolver(cardSchema),
    values: {
      phone: resource.phone ?? "",
      email: resource.email ?? "",
      website: resource.website ?? "",
      hours: resource.hours ?? "",
      description: resource.description ?? "",
      services: (resource.tags ?? []).join(", "),
    },
  });

  const submit = form.handleSubmit((v) => update.mutate(v, { onSuccess: () => setOpen(false) }));

  return (
    <>
      <Button type="button" variant="outline" className="mt-6" onClick={() => setOpen(true)}>
        Edit your listing
      </Button>
      {open && (
        <FormDialog
          title="Edit your listing"
          busy={update.isPending}
          onClose={() => setOpen(false)}
          onSubmit={submit}
        >
          <Form {...form}>
            {FIELDS.map(({ name, label, area, hint }) => (
              <FormField
                key={name}
                control={form.control}
                name={name}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{label}</FormLabel>
                    <FormControl>
                      {area ? <Textarea rows={4} {...field} /> : <Input {...field} />}
                    </FormControl>
                    {hint && <p className="text-sm text-muted-foreground">{hint}</p>}
                    <FormMessage />
                  </FormItem>
                )}
              />
            ))}
            {update.error && (
              <Alert variant="destructive" className="p-3 text-sm">
                Could not save. Try again.
              </Alert>
            )}
          </Form>
        </FormDialog>
      )}
    </>
  );
}
