import { useState } from "react";

import { FormDialog } from "@/components/common/FormDialog";
import { FormField } from "@/components/common/FormField";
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

// edit one row from a field list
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
  const [form, setForm] = useState<Row>(initialData ?? {});
  const [seen, setSeen] = useState(initialData);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");

  // pick up a new row when the parent opens the modal on something else
  if (initialData !== seen) {
    setSeen(initialData);
    if (initialData) setForm(initialData);
  }

  if (!isOpen) return null;

  const submit = async () => {
    setSaving(true);
    setSaveError("");
    try {
      await onSave(form); // the parent closes it on success
    } catch (err) {
      setSaveError((err as Error).message || "Failed to save changes. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const set = (key: string, value: string) => setForm((f) => ({ ...f, [key]: value }));

  return (
    <FormDialog title={title} busy={saving} onClose={onClose} onSubmit={submit}>
      {saveError && (
        <p role="alert" className="rounded-lg bg-destructive/10 px-4 py-3 text-sm break-words text-destructive">
          {saveError}
        </p>
      )}
      {fields.map((f) => {
        const value = form[f.key] == null ? "" : String(form[f.key]);
        return (
          <FormField key={f.key} id={f.key} label={f.label}>
            {f.type === "textarea" ? (
              <Textarea
                id={f.key}
                value={value}
                required={f.required}
                rows={4}
                onChange={(e) => set(f.key, e.target.value)}
              />
            ) : f.type === "select" ? (
              <Select value={value} onValueChange={(v) => set(f.key, v)}>
                <SelectTrigger id={f.key} className="w-full">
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
                id={f.key}
                type={f.type || "text"}
                value={value}
                required={f.required}
                disabled={f.disabled}
                onChange={(e) => set(f.key, e.target.value)}
              />
            )}
          </FormField>
        );
      })}
    </FormDialog>
  );
}
