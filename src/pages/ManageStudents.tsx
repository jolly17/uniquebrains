import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { Plus } from "lucide-react";
import { toast } from "sonner";

import { CheckboxGrid } from "@/components/common/CheckboxGrid";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { TextField } from "@/components/CourseForm";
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
import { Form, FormField } from "@/components/ui/form";
import { useAuth, type ChildStudent } from "@/context/AuthContext";
import { toggle } from "@/lib/courseForm";
import { cn } from "@/lib/utils";
import { studentSchema, type StudentValues } from "@/schema/student";

const NEEDS = [
  { value: "autism", label: "Autism spectrum" },
  { value: "adhd", label: "ADHD" },
  { value: "dyslexia", label: "Dyslexia" },
  { value: "multiple", label: "Multiple conditions" },
  { value: "other", label: "Other" },
];
const needLabel = (v: string) => NEEDS.find((n) => n.value === v)?.label ?? v;
const capitalize = (s?: string) => (s ? s[0].toUpperCase() + s.slice(1).toLowerCase() : "");
const EMPTY: StudentValues = { firstName: "", age: "", neurodiversityProfile: [], otherNeeds: "" };

export default function ManageStudents() {
  const { students, addStudent, updateStudent, deleteStudent, activeStudent, switchStudent } =
    useAuth();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<ChildStudent | null>(null);
  const [removing, setRemoving] = useState<ChildStudent | null>(null);
  const form = useForm<StudentValues>({
    resolver: zodResolver(studentSchema),
    defaultValues: EMPTY,
  });
  const needs = useWatch({ control: form.control, name: "neurodiversityProfile" });

  const startAdd = () => {
    form.reset(EMPTY);
    setEditing(null);
    setOpen(true);
  };

  const startEdit = (s: ChildStudent) => {
    form.reset({
      firstName: s.first_name,
      age: String(s.age ?? ""),
      neurodiversityProfile: s.neurodiversity_profile || [],
      otherNeeds: s.other_needs || "",
    });
    setEditing(s);
    setOpen(true);
  };

  const submit = form.handleSubmit((values) => {
    if (editing) {
      updateStudent(editing.id, {
        first_name: values.firstName,
        age: parseInt(values.age),
        neurodiversity_profile: values.neurodiversityProfile,
        other_needs: values.otherNeeds,
      });
    } else {
      addStudent(values);
    }
    setOpen(false);
  });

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
          <Form {...form}>
            <form onSubmit={submit} noValidate className="flex flex-col gap-5">
              <TextField name="firstName" label="First name" className="h-9" required />
              <TextField
                name="age"
                label="Age"
                className="h-9"
                type="number"
                required
                min="3"
                max="18"
              />
              <FormField
                control={form.control}
                name="neurodiversityProfile"
                render={({ field }) => (
                  <CheckboxGrid
                    name="needs"
                    legend="Learning profile (optional)"
                    options={NEEDS}
                    selected={field.value}
                    onToggle={(v) => field.onChange(toggle(field.value, v))}
                  />
                )}
              />
              {needs.includes("other") && (
                <TextField
                  name="otherNeeds"
                  className="h-9"
                  placeholder="Please describe specific needs..."
                  aria-label="Specific needs"
                />
              )}
              <DialogFooter className="gap-2 sm:gap-0">
                <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit">{editing ? "Update student" : "Add student"}</Button>
              </DialogFooter>
            </form>
          </Form>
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
