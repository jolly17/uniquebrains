import { useEffect, useMemo, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import { zodResolver } from "@hookform/resolvers/zod";
import type { User } from "@supabase/supabase-js";
import { toast } from "sonner";
import { z } from "zod";

import { CheckTilesField, TextAreaField, TextField } from "@/components/AuthShell";
import { confirm } from "@/components/confirm";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Form } from "@/components/ui/form";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/context/AuthContext";
import { updatePassword } from "@/lib/auth";
import { BTN_LIP, SHEET } from "@/lib/styles";
import { supabase } from "@/lib/supabase";
import { cn } from "@/lib/utils";

const NEURODIVERSITY = [
  { value: "none", label: "None / Neurotypical" },
  { value: "autism", label: "Autism Spectrum" },
  { value: "adhd", label: "ADHD" },
  { value: "dyslexia", label: "Dyslexia" },
  { value: "dysgraphia", label: "Dysgraphia" },
  { value: "dyscalculia", label: "Dyscalculia" },
  { value: "other", label: "Other" },
];

const INTERESTS = [
  { value: "art", label: "Art & Drawing" },
  { value: "music", label: "Music" },
  { value: "science", label: "Science" },
  { value: "math", label: "Mathematics" },
  { value: "reading", label: "Reading & Literature" },
  { value: "coding", label: "Coding & Technology" },
  { value: "sports", label: "Sports & Physical Activity" },
  { value: "nature", label: "Nature & Animals" },
  { value: "history", label: "History" },
  { value: "languages", label: "Languages" },
  { value: "gaming", label: "Gaming" },
  { value: "cooking", label: "Cooking & Baking" },
  { value: "other", label: "Other" },
];

const ROLE_LABEL = "Student's/Instructor's";

const profileSchema = z.object({
  firstName: z.string().trim().min(1, "First name is required"),
  lastName: z.string().trim().min(1, "Last name is required"),
  email: z.email("Enter a valid email address"),
  bio: z.string(),
  age: z
    .string()
    .refine((v) => !v || (Number(v) >= 3 && Number(v) <= 100), "Age must be between 3 and 100"),
  expertise: z.array(z.string()),
  neurodiversityProfile: z.array(z.string()),
  interests: z.array(z.string()),
  otherExpertise: z.string(),
  otherInterest: z.string(),
});
type ProfileValues = z.infer<typeof profileSchema>;

const passwordSchema = z
  .object({
    password: z.string().min(8, "Password must be at least 8 characters long."),
    confirm: z.string().min(1, "Please confirm your password."),
  })
  .refine((v) => v.password === v.confirm, {
    path: ["confirm"],
    message: "Passwords do not match.",
  });
type PasswordValues = z.infer<typeof passwordSchema>;

const swapOther = (list: string[], other: string) =>
  list.includes("other") && other.trim()
    ? [...list.filter((v) => v !== "other"), other.trim()]
    : list;

const HELP = "text-base text-(--muted-ink)";

function Section({
  title,
  note,
  children,
}: {
  title: string;
  note?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h2 className="text-[1.375rem]">{title}</h2>
        {note && <p className={`${HELP} max-w-[70ch]`}>{note}</p>}
      </div>
      {children}
    </section>
  );
}

function ChangePasswordSection({ user }: { user: User | null }) {
  const [open, setOpen] = useState(false);
  const form = useForm<PasswordValues>({
    resolver: zodResolver(passwordSchema),
    defaultValues: { password: "", confirm: "" },
  });

  const providers = user?.app_metadata?.providers as string[] | undefined;
  const provider = user?.app_metadata?.provider;
  // google-only accounts have no password yet, so they "set" rather than "change" one
  const googleOnly =
    (provider === "google" || !!providers?.includes("google")) &&
    !(provider === "email" || providers?.includes("email"));

  const close = () => {
    setOpen(false);
    form.reset();
  };

  const submit = async ({ password }: PasswordValues) => {
    try {
      const { error } = await updatePassword(password);
      if (error)
        return toast.error(error.message || "Failed to update password. Please try again.");
      toast.success("Password updated successfully!");
      close();
    } catch {
      toast.error("An unexpected error occurred. Please try again.");
    }
  };

  return (
    <Section
      title="Password & Security"
      note={
        googleOnly
          ? "You signed in with Google. You can set a password below to also be able to sign in with your email and password."
          : "Change your account password. Your new password must be at least 8 characters long."
      }
    >
      {open ? (
        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(submit)}
            className="flex max-w-[26rem] flex-col gap-6"
            noValidate
          >
            <TextField
              control={form.control}
              name="password"
              label="New Password"
              type="password"
              placeholder="Enter new password (min 8 characters)"
              autoComplete="new-password"
            />
            <TextField
              control={form.control}
              name="confirm"
              label="Confirm New Password"
              type="password"
              placeholder="Confirm new password"
              autoComplete="new-password"
            />
            <div className="flex gap-3">
              <Button type="button" variant="outline" className={BTN_LIP.outline} onClick={close}>
                Cancel
              </Button>
              <Button
                type="submit"
                className={BTN_LIP.default}
                disabled={form.formState.isSubmitting}
              >
                {form.formState.isSubmitting
                  ? "Updating..."
                  : googleOnly
                    ? "Set Password"
                    : "Update Password"}
              </Button>
            </div>
          </form>
        </Form>
      ) : (
        <div>
          <Button
            type="button"
            variant="outline"
            className={BTN_LIP.outline}
            onClick={() => setOpen(true)}
          >
            {googleOnly ? "Set Password" : "Change Password"}
          </Button>
        </div>
      )}
    </Section>
  );
}

export default function StudentProfile() {
  const { user, profile } = useAuth();
  const navigate = useNavigate();
  const isInstructor = profile?.role === "instructor";

  const fromProfile = useMemo<ProfileValues>(
    () => ({
      firstName: profile?.first_name || "",
      lastName: profile?.last_name || "",
      email: profile?.email || user?.email || "",
      bio: profile?.bio || "",
      age: profile?.age ? String(profile.age) : "",
      expertise: profile?.expertise || [],
      neurodiversityProfile: profile?.neurodiversity_profile || [],
      interests: profile?.interests || [],
      otherExpertise: "",
      otherInterest: "",
    }),
    [profile, user],
  );
  const form = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: fromProfile,
  });
  const { reset } = form;
  const { isDirty, isSubmitting } = form.formState;
  // pick up the profile if it lands after mount
  useEffect(() => {
    reset(fromProfile);
  }, [fromProfile, reset]);

  const expertise = useWatch({ control: form.control, name: "expertise" });
  const interests = useWatch({ control: form.control, name: "interests" });

  const save = async (v: ProfileValues) => {
    if (!user) return toast.error("You must be logged in to update your profile");
    try {
      const { error } = await supabase
        .from("profiles")
        .update({
          first_name: v.firstName,
          last_name: v.lastName,
          email: v.email,
          bio: v.bio,
          age: v.age ? parseInt(v.age) : null,
          expertise: swapOther(v.expertise, v.otherExpertise),
          neurodiversity_profile: v.neurodiversityProfile,
          interests: swapOther(v.interests, v.otherInterest),
        })
        .eq("id", user.id);
      if (error) {
        console.error("Error updating profile:", error);
        return toast.error("Failed to update profile. Please try again.");
      }
      toast.success("Profile updated successfully!");
      reset(v);
    } catch (err) {
      console.error("Error updating profile:", err);
      toast.error("An error occurred. Please try again.");
    }
  };

  const deleteAccount = async () => {
    const ok = await confirm({
      title: "Are you sure you want to delete your account?",
      description: "This action cannot be undone and all your data will be permanently deleted.",
      confirmLabel: "Delete Account",
      destructive: true,
    });
    if (ok) toast.info("Account deletion will be implemented soon.");
  };

  const first = profile?.first_name || user?.email || "";
  const fullName = `${profile?.first_name || ""} ${profile?.last_name || ""}`.trim();

  return (
    <div className="max-w-[800px]">
      <div className="mb-8 flex items-center gap-4 max-md:flex-wrap">
        <Avatar className="size-16">
          <AvatarImage src={profile?.avatar_url || undefined} alt="" />
          <AvatarFallback className="bg-(--sec-tint) text-xl font-extrabold text-(--sec)">
            {first.charAt(0).toUpperCase()}
          </AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1">
          <h1 className="text-[2rem]">My Profile</h1>
          {fullName && <p className="m-0 font-bold text-(--ink)">{fullName}</p>}
          <p className={HELP}>
            {isInstructor
              ? "Manage your personal information and teaching profile"
              : "Manage your personal information and learning preferences"}
          </p>
        </div>
        <Button
          type="button"
          className={BTN_LIP.default}
          onClick={() => navigate("/courses/my-courses")}
        >
          My Courses
        </Button>
      </div>

      <Tabs defaultValue="profile" className="gap-8">
        <TabsList className="h-11 w-full justify-start overflow-x-auto sm:w-fit">
          <TabsTrigger value="profile" className="px-5 text-base">
            Profile
          </TabsTrigger>
          <TabsTrigger value="security" className="px-5 text-base">
            Security
          </TabsTrigger>
          <TabsTrigger value="account" className="px-5 text-base">
            Account
          </TabsTrigger>
        </TabsList>

        <TabsContent value="profile">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(save)} className="flex flex-col gap-12" noValidate>
              <Section title="Personal Information">
                <div className="grid grid-cols-2 gap-6 max-md:grid-cols-1">
                  <TextField
                    control={form.control}
                    name="firstName"
                    label={`${ROLE_LABEL} First Name`}
                  />
                  <TextField
                    control={form.control}
                    name="lastName"
                    label={`${ROLE_LABEL} Last Name`}
                  />
                </div>
                <TextField control={form.control} name="email" label="Email Address" type="email" />
                {!isInstructor && (
                  <TextField
                    control={form.control}
                    name="age"
                    label={`${ROLE_LABEL} Age`}
                    type="number"
                    min={3}
                    max={100}
                    placeholder="Enter age"
                    className="max-w-40"
                  />
                )}
              </Section>

              {isInstructor ? (
                <Section
                  title="About You"
                  note="Tell families about your teaching experience, approach, and any additional information that helps them understand your expertise."
                >
                  <TextAreaField
                    control={form.control}
                    name="bio"
                    label=""
                    rows={6}
                    placeholder="e.g., I'm a certified special education teacher with 10 years of experience working with neurodivergent children. I specialize in creating inclusive learning environments and adapting teaching methods to each student's unique needs..."
                  />
                  <CheckTilesField
                    control={form.control}
                    name="expertise"
                    label="Your Teaching Specializations"
                    hint="What neurodiversity areas do you specialize in or have experience teaching?"
                    options={NEURODIVERSITY}
                  />
                  {expertise.includes("other") && (
                    <TextField
                      control={form.control}
                      name="otherExpertise"
                      label="Please specify other expertise:"
                      placeholder="e.g., Sensory Processing Disorder"
                    />
                  )}
                </Section>
              ) : (
                <Section
                  title="About the Student/Instructor"
                  note="Tell us about the student/instructor, their learning goals, and any additional information that helps support them better."
                >
                  <TextAreaField
                    control={form.control}
                    name="bio"
                    label=""
                    rows={4}
                    placeholder="e.g., I love art and music, and I'm excited to learn new things. I learn best with visual aids and hands-on activities..."
                  />
                  <CheckTilesField
                    control={form.control}
                    name="interests"
                    label={`${ROLE_LABEL} Interests`}
                    hint="What topics or activities does the student/instructor enjoy?"
                    options={INTERESTS}
                  />
                  {interests.includes("other") && (
                    <TextField
                      control={form.control}
                      name="otherInterest"
                      label="Please specify other interest:"
                      placeholder="e.g., Robotics, Photography"
                    />
                  )}
                </Section>
              )}

              <Section
                title="Student's/Instructor's Unique Mind"
                note={
                  isInstructor
                    ? "Share what makes your mind unique to help students understand your teaching approach and create a more inclusive learning environment. This information is visible to enrolled students."
                    : "Help us understand what makes the student's/instructor's mind unique so we can provide the best support. This information is private and only shared with enrolled course members."
                }
              >
                <CheckTilesField
                  control={form.control}
                  name="neurodiversityProfile"
                  label="What's unique about the student's/instructor's mind? (Select all that apply)"
                  options={NEURODIVERSITY}
                />
              </Section>

              {isDirty && (
                <div
                  className={cn(
                    SHEET,
                    "sticky bottom-4 flex justify-end gap-3 p-4 max-md:flex-col",
                  )}
                >
                  <Button
                    type="button"
                    variant="outline"
                    className={BTN_LIP.outline}
                    onClick={() => reset()}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" className={BTN_LIP.default} disabled={isSubmitting}>
                    Save Changes
                  </Button>
                </div>
              )}
            </form>
          </Form>
        </TabsContent>

        <TabsContent value="security">
          <ChangePasswordSection user={user} />
        </TabsContent>

        <TabsContent value="account">
          <Section
            title="Account Management"
            note="Permanently delete your account and all associated data. This action cannot be undone."
          >
            <div>
              <Button
                type="button"
                variant="destructive"
                className={BTN_LIP.destructive}
                onClick={deleteAccount}
              >
                Delete Account
              </Button>
            </div>
          </Section>
        </TabsContent>
      </Tabs>
    </div>
  );
}
