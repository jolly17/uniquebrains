import { toast } from "sonner";
import { useEffect, useState, type FormEvent } from "react";
import { useLocation, useNavigate } from "react-router-dom";

import { AuthError, AuthField, AuthShell } from "@/components/AuthShell";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/context/AuthContext";
import { PILL } from "@/lib/styles";
import { supabase } from "@/lib/supabase";

const OPTIONS = [
  { value: "none", label: "None / Neurotypical" },
  { value: "autism", label: "Autism Spectrum" },
  { value: "adhd", label: "ADHD" },
  { value: "dyslexia", label: "Dyslexia" },
  { value: "dysgraphia", label: "Dysgraphia" },
  { value: "dyscalculia", label: "Dyscalculia" },
  { value: "other", label: "Other" },
];

const SECTION = "flex flex-col gap-3";
const SECTION_TITLE = "text-xl font-bold";
const NOTE = "text-muted-foreground";
export default function Onboarding() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const state = location.state as { userId?: string; userName?: string } | null;
  const userId = user?.id || state?.userId;
  const userName = state?.userName || user?.user_metadata?.full_name?.split(" ")[0] || "there";

  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    neurodiversityProfile: [] as string[],
    bio: "",
    otherNeurodiversity: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [nameError, setNameError] = useState("");

  useEffect(() => {
    if (!userId) return console.error("No user ID available for onboarding");
    supabase
      .from("profiles")
      .select("*")
      .eq("id", userId)
      .single()
      .then(({ data, error }) => {
        if (error) return console.error("Error fetching profile:", error);
        if (data)
          setForm({
            firstName: data.first_name || "",
            lastName: data.last_name || "",
            neurodiversityProfile: data.neurodiversity_profile || [],
            bio: data.bio || "",
            otherNeurodiversity: "",
          });
      });
  }, [userId]);

  const toggle = (value: string) =>
    setForm((f) => ({
      ...f,
      neurodiversityProfile: f.neurodiversityProfile.includes(value)
        ? f.neurodiversityProfile.filter((v) => v !== value)
        : [...f.neurodiversityProfile, value],
    }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setNameError("");
    if (!userId) return void toast.error("We couldn't find your account. Sign in again.");
    if (!form.firstName.trim()) return setNameError("First name is required");
    if (!form.lastName.trim()) return setNameError("Last name is required");

    setSubmitting(true);
    try {
      let profile = [...form.neurodiversityProfile];
      if (profile.includes("other") && form.otherNeurodiversity.trim()) {
        profile = [...profile.filter((v) => v !== "other"), form.otherNeurodiversity.trim()];
      }
      const { error } = await supabase
        .from("profiles")
        .update({
          first_name: form.firstName.trim(),
          last_name: form.lastName.trim(),
          neurodiversity_profile: profile,
          bio: form.bio.trim() || null,
        })
        .eq("id", userId);
      if (error) {
        console.error("Error updating profile:", error);
        toast.error("Your profile didn't save. Try again.");
        return setSubmitting(false);
      }
      navigate("/courses/my-courses");
    } catch (err) {
      console.error("Onboarding error:", err);
      toast.error("Something went wrong saving your profile. Try again.");
      setSubmitting(false);
    }
  };

  const nameField = (key: "firstName" | "lastName", label: string) => (
    <AuthField
      id={key}
      label={label}
      value={form[key]}
      onChange={(e) => {
        setForm({ ...form, [key]: e.target.value });
        setNameError("");
      }}
      placeholder={`Enter your ${label.toLowerCase()}`}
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
      <form onSubmit={submit} className="flex flex-col gap-8">
        <div className={SECTION}>
          <h3 className={SECTION_TITLE}>Your name</h3>
          <p className={NOTE}>
            Please confirm your first and last name. This will be visible to other users on the
            platform.
          </p>
          <AuthError>{nameError}</AuthError>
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
          <div className="flex flex-col gap-3">
            {OPTIONS.map((o) => (
              <Label
                key={o.value}
                className="cursor-pointer gap-3 rounded-xl border-2 border-edge bg-card p-3 text-base font-bold"
              >
                <Checkbox
                  checked={form.neurodiversityProfile.includes(o.value)}
                  onCheckedChange={() => toggle(o.value)}
                  className="size-5"
                />
                {o.label}
              </Label>
            ))}
          </div>
          {form.neurodiversityProfile.includes("other") && (
            <div className="flex flex-col gap-2">
              <Label htmlFor="otherNeurodiversity" className="text-base font-bold">
                Please specify
              </Label>
              <Input
                id="otherNeurodiversity"
                value={form.otherNeurodiversity}
                onChange={(e) => setForm({ ...form, otherNeurodiversity: e.target.value })}
                placeholder="e.g., Sensory Processing Disorder"
                className="h-12 rounded-xl border-2 border-edge px-4 text-base"
              />
            </div>
          )}
        </div>

        <div className={SECTION}>
          <h3 className={SECTION_TITLE}>About you</h3>
          <p className={NOTE}>
            Tell us a bit about yourself, your interests, and what you'd like to learn or teach.
          </p>
          <Textarea
            value={form.bio}
            onChange={(e) => setForm({ ...form, bio: e.target.value })}
            placeholder="e.g., I love art and music, and I'm excited to explore new learning opportunities..."
            rows={5}
            className="rounded-xl border-2 border-edge p-4 text-base"
          />
        </div>

        <Button type="submit" disabled={submitting} className={PILL}>
          {submitting ? "Saving..." : "Complete setup"}
        </Button>
      </form>
    </AuthShell>
  );
}
