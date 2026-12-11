import { useState, type FormEvent } from "react";
import { Plus } from "lucide-react";
import { toast } from "sonner";

import { CheckboxGrid } from "@/components/common/CheckboxGrid";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { FormField } from "@/components/common/FormField";
import { PageContainer, PageHeader, PageTitle } from "@/components/page";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useAuth, type ChildStudent } from "@/context/AuthContext";
import { toggle } from "@/lib/courseForm";
import { cn } from "@/lib/utils";

const NEEDS = [
  { value: "autism", label: "Autism spectrum" },
  { value: "adhd", label: "ADHD" },
  { value: "dyslexia", label: "Dyslexia" },
  { value: "multiple", label: "Multiple conditions" },
  { value: "other", label: "Other" },
];
const needLabel = (v: string) => NEEDS.find((n) => n.value === v)?.label ?? v;
const capitalize = (s?: string) => (s ? s[0].toUpperCase() + s.slice(1).toLowerCase() : "");
const EMPTY = { firstName: "", age: "", neurodiversityProfile: [] as string[], otherNeeds: "" };

export default function ManageStudents() {
  const { students, addStudent, updateStudent, deleteStudent, activeStudent, switchStudent } =
    useAuth();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<ChildStudent | null>(null);
  const [removing, setRemoving] = useState<ChildStudent | null>(null);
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

  const askRemove = (s: ChildStudent) => {
    if (students.length === 1) return toast.error("You must have at least one student profile");
    setRemoving(s);
  };

  return (
    <PageContainer>
      <PageHeader>
        <PageTitle>Manage children profiles</PageTitle>
        <Button type="button" onClick={startAdd} className="self-start">
          <Plus /> Add child
        </Button>
      </PageHeader>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        {students.map((s) => {
          const active = activeStudent?.id === s.id;
          return (
            <Card key={s.id} className={cn(active && "border-primary")}>
              <CardContent className="flex min-w-0 flex-col gap-5">
                <div className="flex min-w-0 gap-4">
                  <Avatar className="size-14">
                    <AvatarFallback className="bg-primary text-xl font-bold text-primary-foreground">
                      {s.first_name?.charAt(0).toUpperCase() || "?"}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <h2 className="text-xl font-bold break-words">{capitalize(s.first_name)}</h2>
                    <p className="text-sm text-muted-foreground">Age: {s.age}</p>
                    {!!s.neurodiversity_profile?.length && (
                      <div className="flex flex-wrap gap-2 py-1">
                        {s.neurodiversity_profile.map((need) => (
                          <Badge key={need} variant="secondary">
                            {needLabel(need)}
                          </Badge>
                        ))}
                      </div>
                    )}
                    <p className="text-sm text-muted-foreground">
                      {s.enrolledCourses?.length || 0} courses enrolled
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {active ? (
                    <Badge className="h-9 px-3">Active</Badge>
                  ) : (
                    <Button
                      type="button"
                      variant="outline"
                      className="min-h-10 flex-1 sm:flex-none"
                      onClick={() => switchStudent(s.id)}
                    >
                      Switch to
                    </Button>
                  )}
                  <Button
                    type="button"
                    variant="outline"
                    className="min-h-10 flex-1 sm:flex-none"
                    onClick={() => startEdit(s)}
                  >
                    Edit
                  </Button>
                  <Button
                    type="button"
                    variant="destructive"
                    className="min-h-10 flex-1 sm:flex-none"
                    onClick={() => askRemove(s)}
                  >
                    Delete
                  </Button>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit student" : "Add new student"}</DialogTitle>
            <DialogDescription>Details used to personalise their courses.</DialogDescription>
          </DialogHeader>
          <form onSubmit={submit} className="flex flex-col gap-5">
            <FormField id="firstName" label="First name">
              <Input
                id="firstName"
                value={form.firstName}
                onChange={(e) => setForm({ ...form, firstName: e.target.value })}
                required
              />
            </FormField>
            <FormField id="age" label="Age">
              <Input
                id="age"
                type="number"
                value={form.age}
                onChange={(e) => setForm({ ...form, age: e.target.value })}
                required
                min="3"
                max="18"
              />
            </FormField>
            <CheckboxGrid
              name="needs"
              legend="Learning profile (optional)"
              options={NEEDS}
              selected={form.neurodiversityProfile}
              onToggle={(v) =>
                setForm({ ...form, neurodiversityProfile: toggle(form.neurodiversityProfile, v) })
              }
            />
            {form.neurodiversityProfile.includes("other") && (
              <Input
                placeholder="Please describe specific needs..."
                aria-label="Specific needs"
                value={form.otherNeeds}
                onChange={(e) => setForm({ ...form, otherNeeds: e.target.value })}
              />
            )}
            <DialogFooter className="gap-2 sm:gap-0">
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">{editing ? "Update student" : "Add student"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {removing && (
        <ConfirmDialog
          title="Delete this student profile?"
          onCancel={() => setRemoving(null)}
          onConfirm={() => {
            deleteStudent(removing.id);
            setRemoving(null);
          }}
        >
          <p>This will remove all their enrollments.</p>
        </ConfirmDialog>
      )}
    </PageContainer>
  );
}
