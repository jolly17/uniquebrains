import { zodResolver } from "@hookform/resolvers/zod";
import { Check, RefreshCw } from "lucide-react";
import { useEffect, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { useLocation, useNavigate } from "react-router-dom";
import { toast } from "sonner";

import { useConfirmCommunityIdentity, useSuggestHandle } from "@/apis/communityIdentity";
import { AuthField, AuthShell } from "@/components/AuthShell";
import { AvatarPickerDialog } from "@/components/AvatarPickerDialog";
import { BrainAvatar } from "@/components/BrainAvatar";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Form, FormControl, FormField, FormItem, FormLabel } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useAuth } from "@/context/AuthContext";
import { useNext } from "@/hooks/useNext";
import { DEFAULT_AVATAR_KEY } from "@/lib/brainAvatar";
import { generateCommunityHandle } from "@/lib/communityHandle";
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

const SECTION = "flex flex-col gap-2.5";
const SECTION_TITLE = "text-xl font-bold";
const NOTE = "text-sm text-muted-foreground";

export default function Onboarding() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const { next } = useNext();
  const [goals, setGoals] = useState<string[]>([]);
  const [communityHandle, setCommunityHandle] = useState(() => generateCommunityHandle());
  const [avatarKey, setAvatarKey] = useState<string>(DEFAULT_AVATAR_KEY);
  const [pickerOpen, setPickerOpen] = useState(false);
  const suggest = useSuggestHandle();
  const confirmIdentity = useConfirmCommunityIdentity();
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
      if (data) {
        if (data.community_handle) setCommunityHandle(data.community_handle);
        if (data.avatar_key) setAvatarKey(data.avatar_key);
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
      }
    });
  }, [userId, reset]);

  // remembered so skipping doesn't bring them back here next sign in
  const finish = () => {
    supabase.auth.updateUser({ data: { onboarded: true } });
    navigate(next || goals[0] || "/", { replace: true });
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
      await confirmIdentity.mutateAsync({
        handle: communityHandle,
        avatarKey,
      });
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
        <form onSubmit={form.handleSubmit(submit)} className="flex flex-col gap-7">
          <div className={SECTION}>
            <h3 className={SECTION_TITLE}>What are you here for? (optional)</h3>
            <p className={NOTE}>
              Pick whatever you&apos;d like to explore first—you can always skip this or visit
              anything later.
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
                  size="sm"
                  className="h-auto px-3.5 py-1.5 text-sm"
                >
                  {g.label}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </div>

          <div className={SECTION}>
            <h3 className={SECTION_TITLE}>Your community name and avatar</h3>
            <p className={NOTE}>
              This is what other members see in the community, in reviews and in comments. Your real
              name stays private.
            </p>
            <Card variant="panel" className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
              <BrainAvatar avatarKey={avatarKey} size="lg" />
              <div className="flex min-w-0 flex-1 flex-col gap-2">
                <div className="flex items-center justify-between gap-2 rounded-xl border border-border bg-muted/40 px-3.5 py-2">
                  <div className="min-w-0">
                    <span className="block text-xs font-medium text-muted-foreground">
                      Community name
                    </span>
                    <strong className="block truncate text-lg font-extrabold">
                      {communityHandle}
                    </strong>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <Check className="size-4 text-success" aria-hidden="true" />
                    <Button
                      type="button"
                      size="icon-sm"
                      variant="outline"
                      aria-label="Suggest another name"
                      disabled={suggest.isPending}
                      onClick={() =>
                        suggest.mutate(undefined, {
                          onSuccess: (nextHandle) => setCommunityHandle(nextHandle),
                        })
                      }
                      className="rounded-full"
                    >
                      <RefreshCw className={`size-3.5 ${suggest.isPending ? "animate-spin" : ""}`} />
                    </Button>
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-success">
                    Nice! This name is available.
                  </span>
                  <Button
                    type="button"
                    size="sm"
                    variant="text"
                    onClick={() => setPickerOpen(true)}
                  >
                    Change avatar
                  </Button>
                </div>
              </div>
            </Card>
          </div>

          <div className={SECTION}>
            <h3 className={SECTION_TITLE}>Your name</h3>
            <p className={NOTE}>
              <strong>Private.</strong> We use it for your courses and emails. It is never shown to
              other members.
            </p>
            <div className="grid gap-4 sm:grid-cols-2">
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
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {OPTIONS.map((o) => (
                    <Label
                      key={o.value}
                      className="cursor-pointer gap-3 rounded-xl border-2 border-edge bg-card p-3 text-sm font-bold transition-colors hover:bg-muted/40"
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
                        className="size-4"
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
                    <FormLabel className="text-sm font-bold">Please specify</FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        placeholder="e.g., Sensory Processing Disorder"
                        className="h-11 rounded-xl border-2 border-edge px-4 text-base"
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
              Tell us a bit about yourself, your interests, and what you&apos;d like to learn or
              teach.
            </p>
            <FormField
              control={form.control}
              name="bio"
              render={({ field }) => (
                <Textarea
                  {...field}
                  placeholder="e.g., I love art and music, and I'm excited to explore new learning opportunities..."
                  rows={4}
                  className="rounded-xl border-2 border-edge p-4 text-base"
                />
              )}
            />
          </div>

          <div className="flex flex-col items-center gap-3 pt-1">
            <Button
              type="submit"
              isLoading={form.formState.isSubmitting}
              size="pill"
              className="w-full sm:w-auto sm:min-w-56"
            >
              {form.formState.isSubmitting ? "Saving..." : "Complete setup"}
            </Button>
            <Button type="button" variant="text" onClick={finish}>
              Skip for now
            </Button>
          </div>
        </form>
      </Form>
      <AvatarPickerDialog
        open={pickerOpen}
        onOpenChange={setPickerOpen}
        initialKey={avatarKey}
        communityHandle={communityHandle}
        onSave={(key) => setAvatarKey(key)}
      />
    </AuthShell>
  );
}
