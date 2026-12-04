import { useState, type FormEvent } from "react";

import { AUTH_INPUT, AUTH_TEXT_INPUT } from "@/components/AuthShell";
import Modal from "@/components/Modal";
import { useAuth, type ChildStudent } from "@/context/AuthContext";
import { toggle } from "@/lib/courseForm";
import {
  BTN_PRIMARY,
  BTN_SECONDARY,
  BTN_SM,
  CHECK_LABEL,
  CHECK_TEXT,
  FORM_GROUP,
  FORM_LABEL,
} from "@/lib/styles";
import { cn } from "@/lib/utils";

const NEEDS: [string, string][] = [
  ["autism", "Autism Spectrum"],
  ["adhd", "ADHD"],
  ["dyslexia", "Dyslexia"],
  ["multiple", "Multiple Conditions"],
  ["other", "Other"],
];
const needLabel = (v: string) => NEEDS.find(([value]) => value === v)?.[1] ?? v;
const capitalize = (s?: string) => (s ? s[0].toUpperCase() + s.slice(1).toLowerCase() : "");
const EMPTY = { firstName: "", age: "", neurodiversityProfile: [] as string[], otherNeeds: "" };
const INPUT = cn(AUTH_INPUT, "bg-white");
const TEXT = cn(AUTH_INPUT, AUTH_TEXT_INPUT);

export default function ManageStudents() {
  const { students, addStudent, updateStudent, deleteStudent, activeStudent, switchStudent } =
    useAuth();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<ChildStudent | null>(null);
  const [form, setForm] = useState(EMPTY);

  const startAdd = () => {
    setForm(EMPTY);
    setEditing(null);
    setOpen(true);
  };

  const startEdit = (s: ChildStudent) => {
    setForm({
      firstName: s.first_name,
      age: String(s.age ?? ""),
      neurodiversityProfile: s.neurodiversity_profile || [],
      otherNeeds: s.other_needs || "",
    });
    setEditing(s);
    setOpen(true);
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (editing) {
      updateStudent(editing.id, {
        first_name: form.firstName,
        age: parseInt(form.age),
        neurodiversity_profile: form.neurodiversityProfile,
        other_needs: form.otherNeeds,
      });
    } else {
      addStudent(form);
    }
    setOpen(false);
    setForm(EMPTY);
  };

  const remove = (id: string) => {
    if (students.length === 1) return alert("You must have at least one student profile");
    if (
      confirm(
        "Are you sure you want to delete this student profile? This will remove all their enrollments.",
      )
    )
      deleteStudent(id);
  };

  return (
    <div className="py-8">
      <div className="mb-6 flex items-center justify-between max-md:flex-col max-md:items-start max-md:gap-4">
        <h1 className="text-[2rem] font-bold text-(--text-primary)">Manage Children Profiles</h1>
        <button type="button" onClick={startAdd} className={BTN_PRIMARY}>
          + Add Child
        </button>
      </div>

      <div className="grid grid-cols-[repeat(auto-fill,minmax(350px,1fr))] gap-6 max-md:grid-cols-[1fr]">
        {students.map((s) => {
          const active = activeStudent?.id === s.id;
          return (
            <div
              key={s.id}
              className={cn(
                "flex items-center justify-between gap-6 rounded-xl border border-(--border-color) bg-white p-6 transition-all duration-300 max-md:flex-col max-md:items-start dark:bg-[#1f2937]",
                active && "border-(--primary-color) shadow-[0_4px_12px_rgba(79,70,229,0.15)]",
              )}
            >
              <div className="mb-6 flex flex-1 gap-4">
                <div className="flex size-[60px] shrink-0 items-center justify-center rounded-full bg-linear-135 from-[#667eea] to-[#764ba2] text-[24px] leading-[1.6] font-bold text-white">
                  {s.first_name?.charAt(0).toUpperCase() || "?"}
                </div>
                <div className="flex-1">
                  <h3 className="mb-1 text-[1.25rem] font-bold text-(--text-primary)">
                    {capitalize(s.first_name)}
                  </h3>
                  <p className="mb-2 text-[0.875rem] text-(--text-secondary)">Age: {s.age}</p>
                  {!!s.neurodiversity_profile?.length && (
                    <div className="mx-auto flex max-w-[800px] flex-wrap gap-2">
                      {s.neurodiversity_profile.map((need) => (
                        <span
                          key={need}
                          className="inline-block rounded-2xl bg-[#dbeafe] px-3 py-1 text-[0.875rem] font-medium text-[#1e40af] uppercase"
                        >
                          {needLabel(need)}
                        </span>
                      ))}
                    </div>
                  )}
                  <p className="text-[0.875rem] text-(--text-secondary)">
                    {s.enrolledCourses?.length || 0} courses enrolled
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 max-md:w-full max-md:flex-col">
                {active ? (
                  <span className="rounded-md bg-[#4f46e5] px-4 py-2 text-[0.875rem] leading-[1.6] font-semibold text-white">
                    Active
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => switchStudent(s.id)}
                    className={cn(BTN_SECONDARY, BTN_SM, "max-md:flex-1")}
                  >
                    Switch To
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => startEdit(s)}
                  className={cn(BTN_SECONDARY, BTN_SM, "max-md:flex-1")}
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => remove(s.id)}
                  className={cn(
                    BTN_SECONDARY,
                    BTN_SM,
                    "text-[#ef4444] shadow-[0_4px_12px_rgba(239,68,68,0.3)] hover:bg-[#ef4444] hover:text-white max-md:flex-1",
                  )}
                >
                  Delete
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {open && (
        <Modal onClose={() => setOpen(false)}>
          <h2 className="mb-2 text-[1.5rem] font-bold text-(--text-primary)">
            {editing ? "Edit Student" : "Add New Student"}
          </h2>
          <form onSubmit={submit}>
            <div className={FORM_GROUP}>
              <label htmlFor="firstName" className={FORM_LABEL}>
                First Name
              </label>
              <input
                id="firstName"
                type="text"
                value={form.firstName}
                onChange={(e) => setForm({ ...form, firstName: e.target.value })}
                required
                className={TEXT}
              />
            </div>

            <div className={FORM_GROUP}>
              <label htmlFor="age" className={FORM_LABEL}>
                Age
              </label>
              <input
                id="age"
                type="number"
                value={form.age}
                onChange={(e) => setForm({ ...form, age: e.target.value })}
                required
                min="3"
                max="18"
                className={INPUT}
              />
            </div>

            <div className={FORM_GROUP}>
              <label className={FORM_LABEL}>Learning Profile (Optional)</label>
              <div className="flex flex-col gap-3">
                {NEEDS.map(([value, label]) => (
                  <label key={value} className={CHECK_LABEL}>
                    <input
                      type="checkbox"
                      className="mr-2 size-5 bg-white text-[1rem]"
                      checked={form.neurodiversityProfile.includes(value)}
                      onChange={() =>
                        setForm({
                          ...form,
                          neurodiversityProfile: toggle(form.neurodiversityProfile, value),
                        })
                      }
                    />
                    <span className={CHECK_TEXT}>{label}</span>
                  </label>
                ))}
              </div>
              {form.neurodiversityProfile.includes("other") && (
                <div>
                  <input
                    type="text"
                    placeholder="Please describe specific needs..."
                    value={form.otherNeeds}
                    onChange={(e) => setForm({ ...form, otherNeeds: e.target.value })}
                    className={TEXT}
                  />
                </div>
              )}
            </div>

            <div className="mt-8 flex justify-end gap-4 max-md:flex-col">
              <button type="button" onClick={() => setOpen(false)} className={BTN_SECONDARY}>
                Cancel
              </button>
              <button type="submit" className={BTN_PRIMARY}>
                {editing ? "Update Student" : "Add Student"}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
