import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";

import { FormDialog } from "@/components/common/FormDialog";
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
import { rowSchema } from "@/schema/admin";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Row = Record<string, any>;

export type Field = {
  key: string;
  label: string;
  type?: string;
  required?: boolean;
  disabled?: boolean;
  options?: { value: string; label: string }[];
};

type Props = {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: Row) => Promise<unknown> | void;
  title: string;
  fields: Field[];
  initialData?: Row | null;
};

// edit one row from a field list
export default function EditModal({ isOpen, ...props }: Props) {
  // mounted per open, so the row seeds the form once and refetches leave it alone
  return isOpen ? <EditForm {...props} /> : null;
}

function EditForm({ onClose, onSave, title, fields, initialData }: Omit<Props, "isOpen">) {
  // selects and disabled inputs were never enforced by the browser either
  const required = fields.filter((f) => f.required && !f.disabled && f.type !== "select");
  const form = useForm<Row>({
    resolver: zodResolver(rowSchema(required.map((f) => f.key))),
    defaultValues: initialData ?? {},
  });
  const saving = form.formState.isSubmitting;
  const saveError = form.formState.errors.root?.message;

  const submit = async (data: Row) => {
    try {
      await onSave(data); // the parent closes it on success
    } catch (err) {
      form.setError("root", {
        message: (err as Error).message || "Failed to save changes. Please try again.",
      });
    }
  };

  return (
    <Form {...form}>
      <FormDialog
        title={title}
        busy={saving}
        onClose={onClose}
        onSubmit={form.handleSubmit(submit)}
      >
        {saveError && (
          <p
            role="alert"
            className="rounded-lg bg-destructive/10 px-4 py-3 text-sm break-words text-destructive"
          >
            {saveError}
          </p>
        )}
        {fields.map((f) => (
          <FormField
            key={f.key}
            control={form.control}
            name={f.key}
            render={({ field }) => {
              const value = field.value == null ? "" : String(field.value);
              return (
                <FormItem>
                  <FormLabel>{f.label}</FormLabel>
                  {f.type === "select" ? (
                    <Select value={value} onValueChange={field.onChange}>
                      <FormControl>
                        <SelectTrigger ref={field.ref} className="w-full">
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {f.options?.map((o) => (
                          <SelectItem key={o.value} value={o.value}>
                            {o.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  ) : (
                    <FormControl>
                      {f.type === "textarea" ? (
                        <Textarea {...field} value={value} required={f.required} rows={4} />
                      ) : (
                        <Input
                          {...field}
                          type={f.type || "text"}
                          value={value}
                          required={f.required}
                          disabled={f.disabled}
                        />
                      )}
                    </FormControl>
                  )}
                  <FormMessage />
                </FormItem>
              );
            }}
          />
        ))}
      </FormDialog>
    </Form>
  );
}
