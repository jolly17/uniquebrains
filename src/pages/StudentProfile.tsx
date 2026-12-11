import { useMemo, useState, type ChangeEvent, type FormEvent } from "react";
import { Link } from "react-router-dom";
import type { User } from "@supabase/supabase-js";
import { toast } from "sonner";

import { CheckboxGrid } from "@/components/common/CheckboxGrid";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { FormField } from "@/components/common/FormField";
import { PageContainer, PageDescription, PageHeader, PageTitle } from "@/components/page";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/context/AuthContext";
import { updatePassword } from "@/lib/auth";
import { supabase } from "@/lib/supabase";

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

type ListKey = "expertise" | "neurodiversityProfile" | "interests";
type Form = {
  firstName: string;
  lastName: string;
  email: string;
  bio: string;
  age: string;
  expertise: string[];
  neurodiversityProfile: string[];
  interests: string[];
  otherExpertise: string;
  otherInterest: string;
};

const swapOther = (list: string[], other: string) =>
  list.includes("other") && other.trim()
    ? [...list.filter((v) => v !== "other"), other.trim()]
    : list;

const sameList = (a: string[], b: string[]) => JSON.stringify(a) === JSON.stringify(b);

function ChangePasswordCard({ user }: { user: User | null }) {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);

  const providers = user?.app_metadata?.providers as string[] | undefined;
  const provider = user?.app_metadata?.provider;
  // google-only accounts have no password yet, so they "set" rather than "change" one
  const googleOnly =
    (provider === "google" || !!providers?.includes("google")) &&
    !(provider === "email" || providers?.includes("email"));

  const close = () => {
    setOpen(false);
    setPassword("");
    setConfirm("");
    setError("");
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    if (password !== confirm) return setError("Passwords do not match.");
    if (password.length < 8) return setError("Password must be at least 8 characters long.");

    setLoading(true);
    try {
      const { error } = await updatePassword(password);
      if (error) return setError(error.message || "Failed to update password. Please try again.");
      toast.success("Password updated");
      close();
    } catch {
      setError("An unexpected error occurred. Please try again.");
    } finally {
      setLoading(false);
    }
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
          <form onSubmit={submit} className="flex max-w-md flex-col gap-5">
            {error && (
              <p
                role="alert"
                className="rounded-lg border border-destructive bg-destructive/10 px-4 py-3 text-sm text-destructive"
              >
                {error}
              </p>
            )}
            <FormField id="newPassword" label="New password">
              <Input
                id="newPassword"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={8}
                placeholder="At least 8 characters"
              />
            </FormField>
            <FormField id="confirmPassword" label="Confirm new password">
              <Input
                id="confirmPassword"
                type="password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                required
                minLength={8}
                placeholder="Repeat the password"
              />
            </FormField>
            <div className="flex flex-wrap gap-3">
              <Button type="button" variant="outline" onClick={close}>
                Cancel
              </Button>
              <Button type="submit" disabled={loading}>
                {loading ? "Updating..." : googleOnly ? "Set password" : "Update password"}
              </Button>
            </div>
          </form>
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

  const fromProfile = useMemo<Form>(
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
  const [saved, setSaved] = useState<Form | null>(null);
  const [draft, setDraft] = useState<Form | null>(null);
  const original = saved ?? fromProfile;
  const form = draft ?? original;

  const hasChanges =
    !!draft &&
    ((["firstName", "lastName", "email", "bio", "age"] as const).some(
      (k) => draft[k] !== original[k],
    ) ||
      (["expertise", "neurodiversityProfile", "interests"] as const).some(
        (k) => !sameList(draft[k], original[k]),
      ));

  const set = (patch: Partial<Form>) => setDraft({ ...form, ...patch });
  const onInput = (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    set({ [e.target.name]: e.target.value });
  const toggle = (key: ListKey) => (value: string) =>
    set({
      [key]: form[key].includes(value)
        ? form[key].filter((v) => v !== value)
        : [...form[key], value],
    });

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return toast.error("You must be logged in to update your profile");
    try {
      const { error } = await supabase
        .from("profiles")
        .update({
          first_name: form.firstName,
          last_name: form.lastName,
          email: form.email,
          bio: form.bio,
          age: form.age ? parseInt(form.age) : null,
          expertise: swapOther(form.expertise, form.otherExpertise),
          neurodiversity_profile: form.neurodiversityProfile,
          interests: swapOther(form.interests, form.otherInterest),
        })
        .eq("id", user.id);
      if (error) {
        console.error("Error updating profile:", error);
        return toast.error("Failed to update profile. Please try again.");
      }
      toast.success("Profile updated");
      setSaved(form);
      setDraft(null);
    } catch (err) {
      console.error("Error updating profile:", err);
      toast.error("An error occurred. Please try again.");
    }
  };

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
          <form onSubmit={save} className="flex flex-col gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-xl">Personal information</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col gap-5">
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  {(["firstName", "lastName"] as const).map((key) => (
                    <FormField
                      key={key}
                      id={key}
                      label={`${ROLE_LABEL} ${key === "firstName" ? "first" : "last"} name`}
                    >
                      <Input id={key} name={key} value={form[key]} onChange={onInput} required />
                    </FormField>
                  ))}
                </div>
                <FormField id="email" label="Email address">
                  <Input
                    id="email"
                    name="email"
                    type="email"
                    value={form.email}
                    onChange={onInput}
                    required
                  />
                </FormField>
                {!isInstructor && (
                  <FormField id="age" label={`${ROLE_LABEL} age`}>
                    <Input
                      id="age"
                      name="age"
                      type="number"
                      min="3"
                      max="100"
                      value={form.age}
                      onChange={onInput}
                      placeholder="Enter age"
                      className="sm:max-w-40"
                    />
                  </FormField>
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
                  <Textarea
                    id="bio"
                    name="bio"
                    aria-label="About you"
                    value={form.bio}
                    onChange={onInput}
                    rows={6}
                    placeholder="e.g., I'm a certified special education teacher with 10 years of experience working with neurodivergent children. I specialize in creating inclusive learning environments and adapting teaching methods to each student's unique needs..."
                    className="min-h-40"
                  />
                  <CheckboxGrid
                    name="expertise"
                    legend="Your teaching specializations"
                    hint="What neurodiversity areas do you specialize in or have experience teaching?"
                    options={NEURODIVERSITY}
                    selected={form.expertise}
                    onToggle={toggle("expertise")}
                  />
                  {form.expertise.includes("other") && (
                    <FormField id="otherExpertise" label="Please specify other expertise">
                      <Input
                        id="otherExpertise"
                        name="otherExpertise"
                        value={form.otherExpertise}
                        onChange={onInput}
                        placeholder="e.g., Sensory processing disorder"
                      />
                    </FormField>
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
                  <Textarea
                    id="bio"
                    name="bio"
                    aria-label="About the student/instructor"
                    value={form.bio}
                    onChange={onInput}
                    rows={4}
                    placeholder="e.g., I love art and music, and I'm excited to learn new things. I learn best with visual aids and hands-on activities..."
                    className="min-h-32"
                  />
                  <CheckboxGrid
                    name="interests"
                    legend={`${ROLE_LABEL} interests`}
                    hint="What topics or activities does the student/instructor enjoy?"
                    options={INTERESTS}
                    selected={form.interests}
                    onToggle={toggle("interests")}
                  />
                  {form.interests.includes("other") && (
                    <FormField id="otherInterest" label="Please specify other interest">
                      <Input
                        id="otherInterest"
                        name="otherInterest"
                        value={form.otherInterest}
                        onChange={onInput}
                        placeholder="e.g., Robotics, photography"
                      />
                    </FormField>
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
                <CheckboxGrid
                  name="neurodiversity"
                  legend="What's unique about the student's/instructor's mind? (select all that apply)"
                  options={NEURODIVERSITY}
                  selected={form.neurodiversityProfile}
                  onToggle={toggle("neurodiversityProfile")}
                />
              </CardContent>
            </Card>

            {hasChanges && (
              <div className="sticky bottom-0 -mx-4 flex flex-col-reverse gap-3 border-t border-border bg-background px-4 py-3 sm:static sm:mx-0 sm:flex-row sm:justify-end sm:border-0 sm:px-0">
                <Button type="button" variant="outline" onClick={() => setDraft(null)}>
                  Cancel
                </Button>
                <Button type="submit">Save changes</Button>
              </div>
            )}
          </form>
        </TabsContent>

        <TabsContent value="account" className="mt-4 flex flex-col gap-6">
          <ChangePasswordCard user={user} />
          <DeleteAccountCard />
        </TabsContent>
      </Tabs>
    </PageContainer>
  );
}
