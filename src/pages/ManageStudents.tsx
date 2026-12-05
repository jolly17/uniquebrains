import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { confirm } from "@/components/confirm";
import { TextField } from "@/components/CourseForm";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { BTN_LIP, PRESS, SHEET } from "@/lib/styles";
import { cn } from "@/lib/utils";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Form, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useAuth, type ChildStudent } from "@/context/AuthContext";

const NEEDS: [string, string][] = [
  ["autism", "Autism Spectrum"],
  ["adhd", "ADHD"],
  ["dyslexia", "Dyslexia"],
  ["multiple", "Multiple Conditions"],
  ["other", "Other"],
];
const needLabel = (v: string) => NEEDS.find(([value]) => value === v)?.[1] ?? v;
const capitalize = (s?: string) => (s ? s[0].toUpperCase() + s.slice(1).toLowerCase() : "");

const schema = z.object({
  firstName: z.string().trim().min(1, "First name is required"),
  age: z
    .string()
    .min(1, "Age is required")
    .refine((v) => Number(v) >= 3 && Number(v) <= 18, "Age must be between 3 and 18"),
  neurodiversityProfile: z.array(z.string()),
  otherNeeds: z.string(),
});
type Values = z.infer<typeof schema>;
const EMPTY: Values = { firstName: "", age: "", neurodiversityProfile: [], otherNeeds: "" };

export default function ManageStudents() {
  const { students, addStudent, updateStudent, deleteStudent, activeStudent, switchStudent } =
    useAuth();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<ChildStudent | null>(null);
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: EMPTY });
  const { control } = form;
  const profile = useWatch({ control, name: "neurodiversityProfile" });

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

  const submit = (v: Values) => {
    if (editing) {
      updateStudent(editing.id, {
        first_name: v.firstName,
        age: parseInt(v.age),
        neurodiversity_profile: v.neurodiversityProfile,
        other_needs: v.otherNeeds,
      });
    } else {
      addStudent(v);
    }
    setOpen(false);
  };

  const remove = async (id: string) => {
    if (students.length === 1) return toast.error("You must have at least one student profile");
    const ok = await confirm({
      title: "Are you sure you want to delete this student profile?",
      description: "This will remove all their enrollments.",
      confirmLabel: "Delete",
      destructive: true,
    });
    if (ok) deleteStudent(id);
  };

  return (
    <div>
      <div className="mb-8 flex items-center justify-between gap-4 max-md:flex-col max-md:items-start">
        <h1>Manage Children Profiles</h1>
        <Button className={cn(BTN_LIP.default, BTN_LIP.lg)} onClick={startAdd}>
          + Add Child
        </Button>
      </div>

      <div className="grid grid-cols-[repeat(auto-fill,minmax(340px,1fr))] gap-6 max-md:grid-cols-1">
        {students.map((s) => {
          const active = activeStudent?.id === s.id;
          return (
            <Card
              key={s.id}
              className={cn(SHEET, "h-full gap-0 py-0 shadow-none", active && "border-(--brand)")}
            >
              <CardContent className="flex h-full flex-col gap-6 p-6">
                <div className="flex gap-4">
                  <Avatar className="size-14">
                    <AvatarFallback className="bg-(--brand) text-xl font-extrabold text-(--on-brand)">
                      {s.first_name?.charAt(0).toUpperCase() || "?"}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex flex-1 flex-col gap-2">
                    <h3>{capitalize(s.first_name)}</h3>
                    <p className="text-[0.9375rem] text-(--muted-ink)">
                      Age {s.age} · {s.enrolledCourses?.length || 0} courses enrolled
                    </p>
                    {!!s.neurodiversity_profile?.length && (
                      <div className="flex flex-wrap gap-2">
                        {s.neurodiversity_profile.map((need) => (
                          <Badge key={need} variant="outline">
                            {needLabel(need)}
                          </Badge>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div className="mt-auto flex flex-wrap gap-2">
                  {active ? (
                    <Badge className="h-8 px-3 text-sm">Active</Badge>
                  ) : (
                    <Button
                      variant="outline"
                      size="sm"
                      className={cn(BTN_LIP.outline, BTN_LIP.sm)}
                      onClick={() => switchStudent(s.id)}
                    >
                      Switch To
                    </Button>
                  )}
                  <Button
                    variant="outline"
                    size="sm"
                    className={cn(BTN_LIP.outline, BTN_LIP.sm)}
                    onClick={() => startEdit(s)}
                  >
                    Edit
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className={cn(BTN_LIP.outline, BTN_LIP.sm, "text-(--danger)")}
                    onClick={() => remove(s.id)}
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
        <DialogContent className="max-h-[90vh] overflow-y-auto shadow-none">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit Student" : "Add New Student"}</DialogTitle>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(submit)} className="flex flex-col gap-6">
              <TextField control={control} name="firstName" label="First Name" />
              <TextField control={control} name="age" label="Age" type="number" min={3} max={18} />

              <FormField
                control={control}
                name="neurodiversityProfile"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Learning Profile (Optional)</FormLabel>
                    <div className="flex flex-col gap-3">
                      {NEEDS.map(([value, text]) => (
                        <label
                          key={value}
                          data-state={field.value.includes(value) ? "on" : "off"}
                          className={cn(PRESS, "flex items-center gap-3 px-4 py-3 font-bold")}
                        >
                          <Checkbox
                            checked={field.value.includes(value)}
                            onCheckedChange={(on) =>
                              field.onChange(
                                on
                                  ? [...field.value, value]
                                  : field.value.filter((x) => x !== value),
                              )
                            }
                          />
                          {text}
                        </label>
                      ))}
                    </div>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {profile.includes("other") && (
                <TextField
                  control={control}
                  name="otherNeeds"
                  label="Describe specific needs"
                  placeholder="Please describe specific needs..."
                />
              )}

              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  className={cn(BTN_LIP.outline, BTN_LIP.lg)}
                  onClick={() => setOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" className={cn(BTN_LIP.default, BTN_LIP.lg)}>
                  {editing ? "Update Student" : "Add Student"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
