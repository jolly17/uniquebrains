import { useState, type FormEvent } from "react";

import Modal, { MODAL_BODY, ModalFooter, ModalHeader } from "@/components/Modal";
import { BTN_PRIMARY, BTN_PRIMARY_OFF, BTN_SECONDARY } from "@/lib/styles";
import { cn } from "@/lib/utils";

import type { Row } from "./DataTable";

export type Field = {
  key: string;
  label: string;
  type?: string;
  required?: boolean;
  disabled?: boolean;
  options?: { value: string; label: string }[];
};

const INPUT =
  "w-full rounded-md border border-(--border-color) bg-white p-3 font-[family-name:inherit] text-[1rem] transition-[border-color] duration-200 focus:border-(--primary-color) focus:shadow-[0_0_0_3px_rgba(79,70,229,0.1)] focus:outline-none disabled:cursor-not-allowed disabled:bg-[#f3f4f6]";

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

  const submit = async (e: FormEvent) => {
    e.preventDefault();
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
    <Modal onClose={onClose} className="shadow-[0_20px_25px_-5px_rgba(0,0,0,0.1)]">
      <ModalHeader title={title} onClose={onClose} />
      <form onSubmit={submit} className={MODAL_BODY}>
        {saveError && (
          <div className="mb-4 flex items-center justify-between gap-3 rounded-md bg-[#fee2e2] px-4 py-3 text-[0.875rem] text-[#991b1b]">
            <span>{saveError}</span>
            <button
              type="button"
              onClick={() => setSaveError("")}
              className="shrink-0 cursor-pointer border-none bg-transparent px-1 text-[1.25rem] text-[#991b1b] opacity-70 transition-opacity duration-200 hover:opacity-100"
            >
              ×
            </button>
          </div>
        )}

        {fields.map((f) => {
          const common = {
            id: f.key,
            value: form[f.key] || "",
            required: f.required,
            onChange: (e: { target: { value: string } }) => set(f.key, e.target.value),
          };
          return (
            <div key={f.key} className="mb-6">
              <label
                htmlFor={f.key}
                className="mb-2 block text-[0.95rem] font-medium text-(--text-primary)"
              >
                {f.label}
              </label>
              {f.type === "textarea" ? (
                <textarea {...common} rows={4} className={cn(INPUT, "min-h-[100px]")} />
              ) : f.type === "select" ? (
                <select {...common} className={INPUT}>
                  {f.options?.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  {...common}
                  type={f.type || "text"}
                  disabled={f.disabled}
                  className={INPUT}
                />
              )}
            </div>
          );
        })}

        <ModalFooter>
          <button type="button" onClick={onClose} className={BTN_SECONDARY}>
            Cancel
          </button>
          <button type="submit" disabled={saving} className={cn(BTN_PRIMARY, BTN_PRIMARY_OFF)}>
            {saving ? "Saving..." : "Save Changes"}
          </button>
        </ModalFooter>
      </form>
    </Modal>
  );
}
