import { zodResolver } from "@hookform/resolvers/zod";
import { useMemo, useState, type ComponentProps } from "react";
import { useForm, useWatch, type Control, type FieldPath, type FieldValues } from "react-hook-form";
import { Link } from "react-router-dom";
import type { User } from "@supabase/supabase-js";
import { toast } from "sonner";

import { useUpdatePassword, useUpdateProfile } from "@/apis/profile";
import { CheckboxGrid } from "@/components/common/CheckboxGrid";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { PageContainer, PageDescription, PageHeader, PageTitle } from "@/components/page";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/context/AuthContext";
import { newPasswordSchema, type NewPasswordValues } from "@/schema/auth";
import { profileSchema, type ProfileValues } from "@/schema/profile";

const NEURODIVERSITY = [
  { value: "none", label: "None / neurotypical" },
  { value: "autism", label: "Autism spectrum" },
  { value: "adhd", label: "ADHD" },
  { value: "dyslexia", label: "Dyslexia" },
  { value: "dysgraphia", label: "Dysgraphia" },
  { value: "dyscalculia", label: "Dyscalculia" },
  { value: "other", label: "Other" },
];

const INTERESTS = [
  { value: "art", label: "Art & drawing" },
  { value: "music", label: "Music" },
  { value: "science", label: "Science" },
  { value: "math", label: "Mathematics" },
  { value: "reading", label: "Reading & literature" },
  { value: "coding", label: "Coding & technology" },
  { value: "sports", label: "Sports & physical activity" },
  { value: "nature", label: "Nature & animals" },
  { value: "history", label: "History" },
  { value: "languages", label: "Languages" },
  { value: "gaming", label: "Gaming" },
  { value: "cooking", label: "Cooking & baking" },
  { value: "other", label: "Other" },
];

const ROLE_LABEL = "Student's/instructor's";

// the "other" text boxes don't count as changes on their own
const TRACKED = [
  "firstName",
  "lastName",
  "email",
  "bio",
  "age",
  "expertise",
  "neurodiversityProfile",
  "interests",
] as const;

const swapOther = (list: string[], other: string) =>
  list.includes("other") && other.trim()
    ? [...list.filter((v) => v !== "other"), other.trim()]
    : list;

function TextField<T extends FieldValues>({
  control,
  name,
  label,
  ...props
}: Omit<ComponentProps<typeof Input>, "name"> & {
  control: Control<T>;
  name: FieldPath<T>;
  label: string;
}) {
  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem>
          <FormLabel>{label}</FormLabel>
          <FormControl>
            <Input {...field} {...props} />
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
  );
}

function ChangePasswordCard({ user }: { user: User | null }) {
  const form = useForm<NewPasswordValues>({
    resolver: zodResolver(newPasswordSchema),
    defaultValues: { newPassword: "", confirmPassword: "" },
  });
  const [open, setOpen] = useState(false);
  const change = useUpdatePassword();
  const loading = change.isPending;
  const error =
    change.error && (change.error.message || "Failed to update password. Please try again.");

  const providers = user?.app_metadata?.providers as string[] | undefined;
  const provider = user?.app_metadata?.provider;
  // google-only accounts have no password yet, so they "set" rather than "change" one
  const googleOnly =
    (provider === "google" || !!providers?.includes("google")) &&
    !(provider === "email" || providers?.includes("email"));

  const close = () => {
    setOpen(false);
    form.reset();
    change.reset();
  };

  const submit = ({ newPassword }: NewPasswordValues) => {
    change.reset();
    change.mutate(newPassword, { onSuccess: close });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">Password and security</CardTitle>
        <CardDescription className="text-base">
          {googleOnly
            ? "You signed in with Google. You can set a password below to also be able to sign in with your email and password."
            : "Change your account password. Your new password must be at least 8 characters long."}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {open ? (
          <Form {...form}>
            <form
              onSubmit={form.handleSubmit(submit, () => change.reset())}
              className="flex max-w-md flex-col gap-5"
            >
              {error && (
                <p
                  role="alert"
                  className="rounded-lg border border-destructive bg-destructive/10 px-4 py-3 text-sm text-destructive"
                >
                  {error}
                </p>
              )}
              <TextField
                control={form.control}
                name="newPassword"
                label="New password"
                type="password"
                required
                minLength={8}
                placeholder="At least 8 characters"
              />
              <TextField
                control={form.control}
                name="confirmPassword"
                label="Confirm new password"
                type="password"
                required
                minLength={8}
                placeholder="Repeat the password"
              />
              <div className="flex flex-wrap gap-3">
                <Button type="button" variant="outline" onClick={close}>
                  Cancel
                </Button>
                <Button type="submit" isLoading={loading}>
                  {loading ? "Updating..." : googleOnly ? "Set password" : "Update password"}
                </Button>
              </div>
            </form>
          </Form>
        ) : (
          <Button type="button" variant="outline" onClick={() => setOpen(true)}>
            {googleOnly ? "Set password" : "Change password"}
          </Button>
        )}
      </CardContent>
    </Card>
  );
}

function DeleteAccountCard() {
  const [open, setOpen] = useState(false);

  return (
    <Card className="border-destructive/60">
      <CardHeader>
        <CardTitle className="text-xl">Delete account</CardTitle>
        <CardDescription className="text-base">
          Permanently delete your account and all associated data. This action cannot be undone.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Button type="button" variant="destructive" onClick={() => setOpen(true)}>
          Delete account
        </Button>
      </CardContent>
      {open && (
        <ConfirmDialog
          title="Delete your account?"
          confirmLabel="Delete account"
          onCancel={() => setOpen(false)}
          onConfirm={() => {
            setOpen(false);
            toast.info("Account deletion will be implemented soon.");
          }}
        >
          <p>This action cannot be undone and all your data will be permanently deleted.</p>
        </ConfirmDialog>
      )}
    </Card>
  );
}

export default function StudentProfile() {
  const { user, profile } = useAuth();
  const update = useUpdateProfile();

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
  // context profile goes stale after a save, so remember what we saved
  const [saved, setSaved] = useState<ProfileValues | null>(null);
  const original = saved ?? fromProfile;
  const form = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: original,
    values: original,
    // a late or refetched profile must not wipe what's being typed
    resetOptions: { keepDirtyValues: true },
  });
  const current = useWatch({ control: form.control }) as ProfileValues;
  const hasChanges = TRACKED.some(
    (k) => JSON.stringify(current[k]) !== JSON.stringify(original[k]),
  );
  const discard = (values: ProfileValues) => form.reset(values, { keepDirtyValues: false });

  const save = (values: ProfileValues) => {
    if (!user) return toast.error("You must be logged in to update your profile");
    const updates = {
      first_name: values.firstName,
      last_name: values.lastName,
      email: values.email,
      bio: values.bio,
      age: values.age ? parseInt(values.age) : null,
      expertise: swapOther(values.expertise, values.otherExpertise),
      neurodiversity_profile: values.neurodiversityProfile,
      interests: swapOther(values.interests, values.otherInterest),
    };
    update.mutate(
      { userId: user.id, updates },
      {
        onSuccess: () => {
          setSaved(values);
          discard(values);
        },
      },
    );
  };

  const checkboxes = (
    key: "expertise" | "neurodiversityProfile" | "interests",
    props: Omit<ComponentProps<typeof CheckboxGrid>, "selected" | "onToggle">,
  ) => (
    <FormField
      control={form.control}
      name={key}
      render={({ field }) => (
        <CheckboxGrid
          {...props}
          selected={field.value}
          onToggle={(value) =>
            field.onChange(
              field.value.includes(value)
                ? field.value.filter((v) => v !== value)
                : [...field.value, value],
            )
          }
        />
      )}
    />
  );

  const isInstructor = profile?.role === "instructor";
  const fullName = `${original.firstName} ${original.lastName}`.trim();
  const initials = (original.firstName[0] || original.email[0] || "?").toUpperCase();

  return (
    <PageContainer narrow>
      <PageHeader>
        <div className="flex min-w-0 items-center gap-4">
          <Avatar className="size-16 text-xl">
            <AvatarFallback className="bg-primary font-bold text-primary-foreground">
              {initials}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <PageTitle>{fullName || "My profile"}</PageTitle>
            <PageDescription className="mt-1">
              {isInstructor
                ? "Manage your personal information and teaching profile"
                : "Manage your personal information and learning preferences"}
            </PageDescription>
          </div>
        </div>
        <Button asChild variant="outline" className="self-start">
          <Link to="/courses/my-courses">My courses</Link>
        </Button>
      </PageHeader>

      <Tabs defaultValue="profile">
        <TabsList className="h-auto w-full justify-start sm:w-fit">
          <TabsTrigger value="profile" className="h-10 flex-1 px-4 text-base sm:flex-none">
            Profile
          </TabsTrigger>
          <TabsTrigger value="account" className="h-10 flex-1 px-4 text-base sm:flex-none">
            Account
          </TabsTrigger>
        </TabsList>

        <TabsContent value="profile" className="mt-4">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(save)} className="flex flex-col gap-6">
              <Card>
                <CardHeader>
                  <CardTitle className="text-xl">Personal information</CardTitle>
                </CardHeader>
                <CardContent className="flex flex-col gap-5">
                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                    {(["firstName", "lastName"] as const).map((key) => (
                      <TextField
                        key={key}
                        control={form.control}
                        name={key}
                        label={`${ROLE_LABEL} ${key === "firstName" ? "first" : "last"} name`}
                        required
                      />
                    ))}
                  </div>
                  <TextField
                    control={form.control}
                    name="email"
                    label="Email address"
                    type="email"
                    required
                  />
                  {!isInstructor && (
                    <TextField
                      control={form.control}
                      name="age"
                      label={`${ROLE_LABEL} age`}
                      type="number"
                      min="3"
                      max="100"
                      placeholder="Enter age"
                      className="sm:max-w-40"
                    />
                  )}
                </CardContent>
              </Card>

              {isInstructor ? (
                <Card>
                  <CardHeader>
                    <CardTitle className="text-xl">About you</CardTitle>
                    <CardDescription className="text-base">
                      Tell families about your teaching experience, approach, and any additional
                      information that helps them understand your expertise.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="flex flex-col gap-5">
                    <FormField
                      control={form.control}
                      name="bio"
                      render={({ field }) => (
                        <Textarea
                          {...field}
                          aria-label="About you"
                          rows={6}
                          placeholder="e.g., I'm a certified special education teacher with 10 years of experience working with neurodivergent children. I specialize in creating inclusive learning environments and adapting teaching methods to each student's unique needs..."
                          className="min-h-40"
                        />
                      )}
                    />
                    {checkboxes("expertise", {
                      name: "expertise",
                      legend: "Your teaching specializations",
                      hint: "What neurodiversity areas do you specialize in or have experience teaching?",
                      options: NEURODIVERSITY,
                    })}
                    {current.expertise.includes("other") && (
                      <TextField
                        control={form.control}
                        name="otherExpertise"
                        label="Please specify other expertise"
                        placeholder="e.g., Sensory processing disorder"
                      />
                    )}
                  </CardContent>
                </Card>
              ) : (
                <Card>
                  <CardHeader>
                    <CardTitle className="text-xl">About the student/instructor</CardTitle>
                    <CardDescription className="text-base">
                      Tell us about the student/instructor, their learning goals, and any additional
                      information that helps support them better.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="flex flex-col gap-5">
                    <FormField
                      control={form.control}
                      name="bio"
                      render={({ field }) => (
                        <Textarea
                          {...field}
                          aria-label="About the student/instructor"
                          rows={4}
                          placeholder="e.g., I love art and music, and I'm excited to learn new things. I learn best with visual aids and hands-on activities..."
                          className="min-h-32"
                        />
                      )}
                    />
                    {checkboxes("interests", {
                      name: "interests",
                      legend: `${ROLE_LABEL} interests`,
                      hint: "What topics or activities does the student/instructor enjoy?",
                      options: INTERESTS,
                    })}
                    {current.interests.includes("other") && (
                      <TextField
                        control={form.control}
                        name="otherInterest"
                        label="Please specify other interest"
                        placeholder="e.g., Robotics, photography"
                      />
                    )}
                  </CardContent>
                </Card>
              )}

              <Card>
                <CardHeader>
                  <CardTitle className="text-xl">{ROLE_LABEL} unique mind</CardTitle>
                  <CardDescription className="text-base">
                    {isInstructor
                      ? "Share what makes your mind unique to help students understand your teaching approach and create a more inclusive learning environment. This information is visible to enrolled students."
                      : "Help us understand what makes the student's/instructor's mind unique so we can provide the best support. This information is private and only shared with enrolled course members."}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {checkboxes("neurodiversityProfile", {
                    name: "neurodiversity",
                    legend:
                      "What's unique about the student's/instructor's mind? (select all that apply)",
                    options: NEURODIVERSITY,
                  })}
                </CardContent>
              </Card>

              {hasChanges && (
                <div className="sticky bottom-0 -mx-4 flex flex-col-reverse gap-3 border-t border-border bg-background px-4 py-3 sm:static sm:mx-0 sm:flex-row sm:justify-end sm:border-0 sm:px-0">
                  <Button type="button" variant="outline" onClick={() => discard(original)}>
                    Cancel
                  </Button>
                  <Button type="submit" isLoading={update.isPending}>
                    Save changes
                  </Button>
                </div>
              )}
            </form>
          </Form>
        </TabsContent>

        <TabsContent value="account" className="mt-4 flex flex-col gap-6">
          <ChangePasswordCard user={user} />
          <DeleteAccountCard />
        </TabsContent>
      </Tabs>
    </PageContainer>
  );
}
