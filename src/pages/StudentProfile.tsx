import { useMemo, useState, type ChangeEvent, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import type { User } from "@supabase/supabase-js";

import { AUTH_GROUP, AUTH_INPUT, AUTH_TEXT_INPUT } from "@/components/AuthShell";
import { useAuth } from "@/context/AuthContext";
import { updatePassword } from "@/lib/auth";
import {
  BTN_DANGER,
  BTN_PRIMARY,
  BTN_SECONDARY,
  FORM_HINT,
  FORM_LABEL,
  SECTION_NOTE,
} from "@/lib/styles";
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

const SECTION = "rounded-xl border border-(--border-color) bg-(--background-light) p-8";
const SECTION_TITLE = "mb-4 text-[1.5rem] font-bold text-(--text-primary) max-md:text-[1.35rem]!";
const TEXT = cn(AUTH_INPUT, AUTH_TEXT_INPUT);
const TEXTAREA = cn(TEXT, "min-h-[200px] resize-y");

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

function CheckGrid({
  options,
  selected,
  onToggle,
}: {
  options: { value: string; label: string }[];
  selected: string[];
  onToggle: (value: string) => void;
}) {
  return (
    <div className="mt-2 grid grid-cols-[repeat(auto-fill,minmax(200px,1fr))] gap-3 max-md:grid-cols-1">
      {options.map((o) => (
        <label
          key={o.value}
          className="mb-2 block cursor-pointer rounded-lg border border-(--border-color) bg-white p-3 text-[15.2px] leading-[1.6] font-medium text-[#374151] transition-all duration-200 hover:border-(--primary-color) hover:bg-[#f9fafb] dark:bg-[#1f2937] dark:text-[#e5e7eb] dark:hover:bg-[#374151]"
        >
          <input
            type="checkbox"
            checked={selected.includes(o.value)}
            onChange={() => onToggle(o.value)}
            className="mr-2 size-5 cursor-pointer"
          />
          <span className="text-[15px] font-medium text-(--text-primary)">{o.label}</span>
        </label>
      ))}
    </div>
  );
}

function ChangePasswordSection({ user }: { user: User | null }) {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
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
    setSuccess("");
    if (password !== confirm) return setError("Passwords do not match.");
    if (password.length < 8) return setError("Password must be at least 8 characters long.");

    setLoading(true);
    try {
      const { error } = await updatePassword(password);
      if (error) return setError(error.message || "Failed to update password. Please try again.");
      setSuccess("Password updated successfully!");
      setPassword("");
      setConfirm("");
      setOpen(false);
      setTimeout(() => setSuccess(""), 5000);
    } catch {
      setError("An unexpected error occurred. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={SECTION}>
      <h2 className={SECTION_TITLE}>🔒 Password & Security</h2>
      <p className={SECTION_NOTE}>
        {googleOnly
          ? "You signed in with Google. You can set a password below to also be able to sign in with your email and password."
          : "Change your account password. Your new password must be at least 8 characters long."}
      </p>

      {success && (
        <div className="mb-4 rounded-lg border-l-4 border-[#22c55e] bg-[#dcfce7] px-4 py-3 text-[0.875rem] text-[#166534]">
          ✅ {success}
        </div>
      )}

      {open ? (
        <form onSubmit={submit} className="flex max-w-[400px] flex-col gap-5">
          {error && (
            <div className="rounded-lg border-l-4 border-[#ef4444] bg-[#fee2e2] px-4 py-3 text-[0.875rem] text-[#991b1b]">
              {error}
            </div>
          )}
          <div className={cn(AUTH_GROUP, "mb-0")}>
            <label htmlFor="newPassword" className={FORM_LABEL}>
              New Password
            </label>
            <input
              id="newPassword"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={8}
              placeholder="Enter new password (min 8 characters)"
              className={AUTH_INPUT}
            />
          </div>
          <div className={cn(AUTH_GROUP, "mb-0")}>
            <label htmlFor="confirmPassword" className={FORM_LABEL}>
              Confirm New Password
            </label>
            <input
              id="confirmPassword"
              type="password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              required
              minLength={8}
              placeholder="Confirm new password"
              className={AUTH_INPUT}
            />
          </div>
          <div className="mt-2 flex gap-4">
            <button type="button" onClick={close} className={BTN_SECONDARY}>
              Cancel
            </button>
            <button type="submit" disabled={loading} className={BTN_PRIMARY}>
              {loading ? "Updating..." : googleOnly ? "Set Password" : "Update Password"}
            </button>
          </div>
        </form>
      ) : (
        <button type="button" onClick={() => setOpen(true)} className={BTN_SECONDARY}>
          {googleOnly ? "🔑 Set Password" : "🔑 Change Password"}
        </button>
      )}
    </div>
  );
}

export default function StudentProfile() {
  const { user, profile } = useAuth();
  const navigate = useNavigate();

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
    if (!user) return alert("You must be logged in to update your profile");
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
        return alert("Failed to update profile. Please try again.");
      }
      alert("Profile updated successfully!");
      setSaved(form);
      setDraft(null);
    } catch (err) {
      console.error("Error updating profile:", err);
      alert("An error occurred. Please try again.");
    }
  };

  const isInstructor = profile?.role === "instructor";

  return (
    <div className="mx-auto flex max-w-[800px] flex-wrap gap-2">
      <div className="mb-8 flex items-center justify-between max-md:flex-col max-md:items-start max-md:gap-4">
        <div>
          <h1 className="mb-2 text-[2rem] font-bold text-(--text-primary)">My Profile</h1>
          <p className="text-[1rem] text-(--text-secondary)">
            {isInstructor
              ? "Manage your personal information and teaching profile"
              : "Manage your personal information and learning preferences"}
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate("/courses/my-courses")}
          className={cn(BTN_PRIMARY, "whitespace-nowrap")}
        >
          📚 My Courses
        </button>
      </div>

      <form onSubmit={save} className="flex flex-col gap-8">
        <div className={SECTION}>
          <h2 className={SECTION_TITLE}>Personal Information</h2>
          <div className="grid grid-cols-2 gap-4 max-md:grid-cols-1">
            {(["firstName", "lastName"] as const).map((key) => (
              <div key={key} className={AUTH_GROUP}>
                <label htmlFor={key} className={FORM_LABEL}>
                  {ROLE_LABEL} {key === "firstName" ? "First" : "Last"} Name
                </label>
                <input
                  id={key}
                  name={key}
                  type="text"
                  value={form[key]}
                  onChange={onInput}
                  required
                  className={TEXT}
                />
              </div>
            ))}
          </div>
          <div className={AUTH_GROUP}>
            <label htmlFor="email" className={FORM_LABEL}>
              Email Address
            </label>
            <input
              id="email"
              name="email"
              type="email"
              value={form.email}
              onChange={onInput}
              required
              className={AUTH_INPUT}
            />
          </div>
          {!isInstructor && (
            <div className={AUTH_GROUP}>
              <label htmlFor="age" className={FORM_LABEL}>
                {ROLE_LABEL} Age
              </label>
              <input
                id="age"
                name="age"
                type="number"
                min="3"
                max="100"
                value={form.age}
                onChange={onInput}
                placeholder="Enter age"
                className={AUTH_INPUT}
              />
            </div>
          )}
        </div>

        {isInstructor ? (
          <div className={SECTION}>
            <h2 className={SECTION_TITLE}>About You</h2>
            <p className={SECTION_NOTE}>
              Tell families about your teaching experience, approach, and any additional information
              that helps them understand your expertise.
            </p>
            <div className={AUTH_GROUP}>
              <textarea
                id="bio"
                name="bio"
                value={form.bio}
                onChange={onInput}
                rows={6}
                placeholder="e.g., I'm a certified special education teacher with 10 years of experience working with neurodivergent children. I specialize in creating inclusive learning environments and adapting teaching methods to each student's unique needs..."
                className={TEXTAREA}
              />
            </div>
            <div className={AUTH_GROUP}>
              <label className={FORM_LABEL}>Your Teaching Specializations</label>
              <p className={FORM_HINT}>
                What neurodiversity areas do you specialize in or have experience teaching?
              </p>
              <CheckGrid
                options={NEURODIVERSITY}
                selected={form.expertise}
                onToggle={toggle("expertise")}
              />
            </div>
            {form.expertise.includes("other") && (
              <div className={AUTH_GROUP}>
                <label htmlFor="otherExpertise" className={FORM_LABEL}>
                  Please specify other expertise:
                </label>
                <input
                  type="text"
                  id="otherExpertise"
                  name="otherExpertise"
                  value={form.otherExpertise}
                  onChange={onInput}
                  placeholder="e.g., Sensory Processing Disorder"
                  className={TEXT}
                />
              </div>
            )}
          </div>
        ) : (
          <div className={SECTION}>
            <h2 className={SECTION_TITLE}>About the Student/Instructor</h2>
            <p className={SECTION_NOTE}>
              Tell us about the student/instructor, their learning goals, and any additional
              information that helps support them better.
            </p>
            <div className={AUTH_GROUP}>
              <textarea
                id="bio"
                name="bio"
                value={form.bio}
                onChange={onInput}
                rows={4}
                placeholder="e.g., I love art and music, and I'm excited to learn new things. I learn best with visual aids and hands-on activities..."
                className={TEXTAREA}
              />
            </div>
            <div className={AUTH_GROUP}>
              <label className={FORM_LABEL}>{ROLE_LABEL} Interests</label>
              <p className={FORM_HINT}>
                What topics or activities does the student/instructor enjoy?
              </p>
              <CheckGrid
                options={INTERESTS}
                selected={form.interests}
                onToggle={toggle("interests")}
              />
            </div>
            {form.interests.includes("other") && (
              <div className={AUTH_GROUP}>
                <label htmlFor="otherInterest" className={FORM_LABEL}>
                  Please specify other interest:
                </label>
                <input
                  type="text"
                  id="otherInterest"
                  name="otherInterest"
                  value={form.otherInterest}
                  onChange={onInput}
                  placeholder="e.g., Robotics, Photography"
                  className={TEXT}
                />
              </div>
            )}
          </div>
        )}

        <div className={SECTION}>
          <h2 className={SECTION_TITLE}>Student's/Instructor's Unique Mind</h2>
          <p className={SECTION_NOTE}>
            {isInstructor
              ? "Share what makes your mind unique to help students understand your teaching approach and create a more inclusive learning environment. This information is visible to enrolled students."
              : "Help us understand what makes the student's/instructor's mind unique so we can provide the best support. This information is private and only shared with enrolled course members."}
          </p>
          <div className={AUTH_GROUP}>
            <label className={FORM_LABEL}>
              What's unique about the student's/instructor's mind? (Select all that apply)
            </label>
            <CheckGrid
              options={NEURODIVERSITY}
              selected={form.neurodiversityProfile}
              onToggle={toggle("neurodiversityProfile")}
            />
          </div>
        </div>

        {hasChanges && (
          <div className="flex justify-end gap-4 pt-4 max-md:flex-col">
            <button type="button" onClick={() => setDraft(null)} className={BTN_SECONDARY}>
              Cancel
            </button>
            <button type="submit" className={BTN_PRIMARY}>
              Save Changes
            </button>
          </div>
        )}
      </form>

      <ChangePasswordSection user={user} />

      <div
        className={cn(
          SECTION,
          "border-[#fecaca] bg-[#fef2f2] dark:border-[#7f1d1d] dark:bg-[rgba(239,68,68,0.1)]",
        )}
      >
        <h2 className={SECTION_TITLE}>Account Management</h2>
        <p className={SECTION_NOTE}>
          Permanently delete your account and all associated data. This action cannot be undone.
        </p>
        <button
          type="button"
          onClick={() => {
            if (
              window.confirm(
                "Are you sure you want to delete your account? This action cannot be undone and all your data will be permanently deleted.",
              )
            )
              alert("Account deletion will be implemented soon.");
          }}
          className={BTN_DANGER}
        >
          Delete Account
        </button>
      </div>
    </div>
  );
}
