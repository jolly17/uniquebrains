import { toast } from "sonner";
import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { useLocation, useNavigate } from "react-router-dom";

import { AuthField, AuthShell } from "@/components/AuthShell";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Form, FormControl, FormField, FormItem, FormLabel } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useAuth } from "@/context/AuthContext";
import { useNext } from "@/hooks/useNext";
import { SECTIONS } from "@/lib/sections";
import { supabase } from "@/lib/supabase";
import { onboardingSchema, type OnboardingValues } from "@/schema/profile";
import { getOwnProfile } from "@/services/profileService";

const OPTIONS = [
  { value: "none", label: "None / Neurotypical" },
  { value: "autism", label: "Autism Spectrum" },
  { value: "adhd", label: "ADHD" },
  { value: "dyslexia", label: "Dyslexia" },
  { value: "dysgraphia", label: "Dysgraphia" },
  { value: "dyscalculia", label: "Dyscalculia" },
  { value: "other", label: "Other" },
];

const GOALS = [
  ...SECTIONS.map((s) => ({ label: s.verb, path: s.path })),
  { label: "Teach a course", path: "/teach" },
];

const SECTION = "flex flex-col gap-3";
const SECTION_TITLE = "text-xl font-bold";
const NOTE = "text-muted-foreground";
export default function Onboarding() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const { next } = useNext();
  const [goals, setGoals] = useState<string[]>([]);
  const state = location.state as { userId?: string; userName?: string } | null;
  const userId = user?.id || state?.userId;
  const userName = state?.userName || user?.user_metadata?.full_name?.split(" ")[0] || "there";

  const form = useForm<OnboardingValues>({
    resolver: zodResolver(onboardingSchema),
    defaultValues: {
      firstName: "",
      lastName: "",
      neurodiversityProfile: [],
      bio: "",
      otherNeurodiversity: "",
    },
  });
  const selected = useWatch({ control: form.control, name: "neurodiversityProfile" });
  const { reset } = form;

  useEffect(() => {
    if (!userId) return console.error("No user ID available for onboarding");
    getOwnProfile(userId).then(({ data, error }) => {
      if (error) return console.error("Error fetching profile:", error);
      if (data)
        reset(
          {
            firstName: data.first_name || "",
            lastName: data.last_name || "",
            neurodiversityProfile: data.neurodiversity_profile || [],
            bio: data.bio || "",
            otherNeurodiversity: "",
          },
          // don't clobber anything typed before the fetch came back
          { keepDirtyValues: true },
        );
    });
  }, [userId, reset]);

  // remembered so skipping doesn't bring them back here next sign in
  const finish = () => {
    supabase.auth.updateUser({ data: { onboarded: true } });
    navigate(next || goals[0] || "/courses/my-courses", { replace: true });
  };

  const submit = async (values: OnboardingValues) => {
    if (!userId) return void toast.error("We couldn't find your account. Sign in again.");

    try {
      let profile = [...values.neurodiversityProfile];
      if (profile.includes("other") && values.otherNeurodiversity.trim()) {
        profile = [...profile.filter((v) => v !== "other"), values.otherNeurodiversity.trim()];
      }
      const { error } = await supabase
        .from("profiles")
        .update({
          first_name: values.firstName.trim(),
          last_name: values.lastName.trim(),
          neurodiversity_profile: profile,
          bio: values.bio.trim() || null,
        })
        .eq("id", userId);
      if (error) {
        console.error("Error updating profile:", error);
        return void toast.error("Your profile didn't save. Try again.");
      }
      finish();
    } catch (err) {
      console.error("Onboarding error:", err);
      toast.error("Something went wrong saving your profile. Try again.");
    }
  };

  const nameField = (name: "firstName" | "lastName", label: string) => (
    <AuthField
      control={form.control}
      name={name}
      label={label}
      placeholder={`Enter your ${label.toLowerCase()}`}
      autoComplete={name === "firstName" ? "given-name" : "family-name"}
      required
    />
  );

  return (
    <AuthShell
      wide
      title={`Welcome to UniqueBrains, ${userName}!`}
      subtitle="Let's set up your profile to get started"
      step={2}
      switchTo={null}
    >
      <Form {...form}>
        <form onSubmit={form.handleSubmit(submit)} className="flex flex-col gap-8">
          <div className={SECTION}>
            <h3 className={SECTION_TITLE}>What are you here for? (optional)</h3>
            <p className={NOTE}>
              Pick whatever you'd like to explore first—you can always skip this or visit anything
              later.
            </p>
            <ToggleGroup
              type="multiple"
              spacing={2}
              value={goals}
              onValueChange={setGoals}
              aria-label="What are you here for?"
              className="flex-wrap justify-start"
            >
              {GOALS.map((g) => (
                <ToggleGroupItem
                  key={g.path}
                  value={g.path}
                  variant="chip"
                  className="h-auto text-base"
                >
                  {g.label}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </div>

          <div className={SECTION}>
            <h3 className={SECTION_TITLE}>Your name</h3>
            <p className={NOTE}>
              Please confirm your first and last name. This will be visible to other users on the
              platform.
            </p>
            <div className="grid gap-5 sm:grid-cols-2">
              {nameField("firstName", "First name")}
              {nameField("lastName", "Last name")}
            </div>
          </div>

          <div className={SECTION}>
            <h3 className={SECTION_TITLE}>Your neurodiversity profile (optional)</h3>
            <p className={NOTE}>
              Help us personalize your experience by sharing your neurodiversity profile. This is
              completely optional.
            </p>
            <FormField
              control={form.control}
              name="neurodiversityProfile"
              render={({ field }) => (
                <div className="flex flex-col gap-3">
                  {OPTIONS.map((o) => (
                    <Label
                      key={o.value}
                      className="cursor-pointer gap-3 rounded-xl border-2 border-edge bg-card p-3 text-base font-bold"
                    >
                      <Checkbox
                        checked={field.value.includes(o.value)}
                        onCheckedChange={() =>
                          field.onChange(
                            field.value.includes(o.value)
                              ? field.value.filter((v) => v !== o.value)
                              : [...field.value, o.value],
                          )
                        }
                        className="size-5"
                      />
                      {o.label}
                    </Label>
                  ))}
                </div>
              )}
            />
            {selected.includes("other") && (
              <FormField
                control={form.control}
                name="otherNeurodiversity"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-base font-bold">Please specify</FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        placeholder="e.g., Sensory Processing Disorder"
                        className="h-12 rounded-xl border-2 border-edge px-4 text-base"
                      />
                    </FormControl>
                  </FormItem>
                )}
              />
            )}
          </div>

          <div className={SECTION}>
            <h3 className={SECTION_TITLE}>About you</h3>
            <p className={NOTE}>
              Tell us a bit about yourself, your interests, and what you'd like to learn or teach.
            </p>
            <FormField
              control={form.control}
              name="bio"
              render={({ field }) => (
                <Textarea
                  {...field}
                  placeholder="e.g., I love art and music, and I'm excited to explore new learning opportunities..."
                  rows={5}
                  className="rounded-xl border-2 border-edge p-4 text-base"
                />
              )}
            />
          </div>

          <Button type="submit" isLoading={form.formState.isSubmitting} size="pill">
            {form.formState.isSubmitting ? "Saving..." : "Complete setup"}
          </Button>
          <Button type="button" variant="link" onClick={finish}>
            Skip for now
          </Button>
        </form>
      </Form>
    </AuthShell>
  );
}
