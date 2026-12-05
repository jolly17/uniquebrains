import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { BTN_LIP } from "@/lib/styles";
import { cn } from "@/lib/utils";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

import type { Row } from "./DataTable";

export type Field = {
  key: string;
  label: string;
  type?: string;
  required?: boolean;
  disabled?: boolean;
  options?: { value: string; label: string }[];
};

export default function EditModal({
  isOpen,
  onClose,
  onSave,
  title,
  fields,
  initialData,
}: {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: Row) => Promise<unknown> | void;
  title: string;
  fields: Field[];
  initialData?: Row | null;
}) {
  const form = useForm<Row>({ defaultValues: initialData ?? {} });
  const [saveError, setSaveError] = useState("");

  useEffect(() => {
    form.reset(initialData ?? {});
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSaveError("");
  }, [initialData, form]);

  const submit = form.handleSubmit(async (values) => {
    setSaveError("");
    try {
      await onSave({ ...initialData, ...values }); // the parent closes it on success
    } catch (err) {
      setSaveError((err as Error).message || "Failed to save changes. Please try again.");
    }
  });
  const saving = form.formState.isSubmitting;

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && !saving && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-[560px]">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription className="sr-only">Edit the fields and save.</DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={submit} className="flex flex-col gap-4">
            {saveError && (
              <p role="alert" className="m-0 text-[0.9375rem] text-(--danger)">
                {saveError}
              </p>
            )}
            {fields.map((f) => (
              <FormField
                key={f.key}
                control={form.control}
                name={f.key}
                rules={f.required ? { required: `${f.label} is required` } : undefined}
                render={({ field }) => (
                  <FormItem className="gap-2">
                    <FormLabel>{f.label}</FormLabel>
                    <FormControl>
                      {f.type === "textarea" ? (
                        <Textarea {...field} value={field.value ?? ""} rows={4} />
                      ) : f.type === "select" ? (
                        <Select value={field.value ?? ""} onValueChange={field.onChange}>
                          <SelectTrigger className="w-full">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {f.options?.map((o) => (
                              <SelectItem key={o.value} value={o.value}>
                                {o.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      ) : (
                        <Input
                          {...field}
                          value={field.value ?? ""}
                          type={f.type || "text"}
                          disabled={f.disabled}
                        />
                      )}
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            ))}
            <DialogFooter className="gap-2">
              <Button
                className={cn(BTN_LIP.outline, BTN_LIP.sm)}
                type="button"
                variant="outline"
                size="sm"
                onClick={onClose}
                disabled={saving}
              >
                Cancel
              </Button>
              <Button
                className={cn(BTN_LIP.default, BTN_LIP.sm)}
                type="submit"
                size="sm"
                disabled={saving}
              >
                {saving ? "Saving..." : "Save Changes"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
