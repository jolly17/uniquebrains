import { useEffect, useState, type FormEvent } from "react";
import { useLocation, useNavigate } from "react-router-dom";

import { AUTH_GROUP, AUTH_INPUT, AUTH_TEXT_INPUT } from "@/components/AuthShell";
import { useAuth } from "@/context/AuthContext";
import { BTN_PRIMARY, FORM_LABEL, SECTION_NOTE } from "@/lib/styles";
import { supabase } from "@/lib/supabase";
import { cn } from "@/lib/utils";

const OPTIONS = [
  { value: "none", label: "None / Neurotypical" },
  { value: "autism", label: "Autism Spectrum" },
  { value: "adhd", label: "ADHD" },
  { value: "dyslexia", label: "Dyslexia" },
  { value: "dysgraphia", label: "Dysgraphia" },
  { value: "dyscalculia", label: "Dyscalculia" },
  { value: "other", label: "Other" },
];

const TEXT = cn(AUTH_INPUT, AUTH_TEXT_INPUT);
const SECTION = "flex flex-col gap-5";
const SECTION_TITLE = "m-0 text-[1.25rem] font-bold text-(--text-primary) max-md:text-[1.35rem]!";
const REQUIRED = <span className="font-semibold text-[#dc2626]">*</span>;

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
    if (!userId) return alert("User ID not found. Please try logging in again.");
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
        alert("Failed to save profile. Please try again.");
        return setSubmitting(false);
      }
      navigate("/courses/my-courses");
    } catch (err) {
      console.error("Onboarding error:", err);
      alert("An error occurred. Please try again.");
      setSubmitting(false);
    }
  };

  const nameField = (key: "firstName" | "lastName", label: string) => (
    <div className={AUTH_GROUP}>
      <label htmlFor={key} className={FORM_LABEL}>
        {label} {REQUIRED}
      </label>
      <input
        type="text"
        id={key}
        value={form[key]}
        onChange={(e) => {
          setForm({ ...form, [key]: e.target.value });
          setNameError("");
        }}
        placeholder={`Enter your ${label.toLowerCase()}`}
        required
        className={TEXT}
      />
    </div>
  );

  return (
    <div className="flex min-h-screen items-center justify-center bg-linear-135 from-[#667eea] to-[#764ba2] p-8 dark:from-[#1e1b4b] dark:to-[#312e81]">
      <div className="dark:bg-[#1f2937]">
        <div className="mb-10 text-center">
          <h1 className="mb-3 text-[2rem] font-bold text-(--text-primary) max-md:text-[1.75rem]!">
            Welcome to UniqueBrains, {userName}! 🎉
          </h1>
          <p>Let's set up your profile to get started</p>
        </div>

        <form onSubmit={submit} className="flex flex-col gap-10">
          <div className={SECTION}>
            <h2 className={SECTION_TITLE}>Your Name {REQUIRED}</h2>
            <p className={SECTION_NOTE}>
              Please confirm your first and last name. This will be visible to other users on the
              platform.
            </p>
            {nameError && (
              <div className="rounded-lg bg-[#fee2e2] px-4 py-3 text-[0.875rem] font-medium text-[#991b1b]">
                {nameError}
              </div>
            )}
            <div className="grid grid-cols-2 gap-4 max-sm:grid-cols-1">
              {nameField("firstName", "First Name")}
              {nameField("lastName", "Last Name")}
            </div>
          </div>

          <div className={SECTION}>
            <h2 className={SECTION_TITLE}>Your Neurodiversity Profile (Optional)</h2>
            <p className={SECTION_NOTE}>
              Help us personalize your experience by sharing your neurodiversity profile. This is
              completely optional.
            </p>
            <div className="flex flex-col gap-3">
              {OPTIONS.map((o) => (
                <label
                  key={o.value}
                  className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-(--border-color) bg-white p-3 text-[0.9rem] font-semibold text-[#374151] transition-all duration-200 hover:border-(--primary-color) hover:bg-[#f9fafb] dark:bg-[#1f2937] dark:text-[#e5e7eb] dark:hover:bg-[#374151]"
                >
                  <input
                    type="checkbox"
                    checked={form.neurodiversityProfile.includes(o.value)}
                    onChange={() => toggle(o.value)}
                    className="mr-2 size-5 cursor-pointer"
                  />
                  <span className="text-[0.9375rem] font-medium text-(--text-primary)">
                    {o.label}
                  </span>
                </label>
              ))}
            </div>
            {form.neurodiversityProfile.includes("other") && (
              <div className={AUTH_GROUP}>
                <label htmlFor="otherNeurodiversity" className={FORM_LABEL}>
                  Please specify:
                </label>
                <input
                  type="text"
                  id="otherNeurodiversity"
                  value={form.otherNeurodiversity}
                  onChange={(e) => setForm({ ...form, otherNeurodiversity: e.target.value })}
                  placeholder="e.g., Sensory Processing Disorder"
                  className={TEXT}
                />
              </div>
            )}
          </div>

          <div className={SECTION}>
            <h2 className={SECTION_TITLE}>About You</h2>
            <p className={SECTION_NOTE}>
              Tell us a bit about yourself, your interests, and what you'd like to learn or teach.
            </p>
            <div className={AUTH_GROUP}>
              <textarea
                value={form.bio}
                onChange={(e) => setForm({ ...form, bio: e.target.value })}
                placeholder="e.g., I love art and music, and I'm excited to explore new learning opportunities..."
                rows={4}
                className={cn(TEXT, "min-h-[200px] resize-y")}
              />
            </div>
          </div>

          <div className="mt-8 flex justify-end gap-4 border-t-2 border-[#f0f0f0] pt-6 max-md:flex-col">
            <button type="submit" disabled={submitting} className={cn(BTN_PRIMARY, "w-full")}>
              {submitting ? "Saving..." : "Complete Setup"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
