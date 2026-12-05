import { useEffect } from "react";
import { useForm, useWatch } from "react-hook-form";
import { useLocation, useNavigate } from "react-router-dom";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { z } from "zod";

import { CheckTilesField, TextAreaField, TextField } from "@/components/AuthShell";
import { Button } from "@/components/ui/button";
import { Form } from "@/components/ui/form";
import { useAuth } from "@/context/AuthContext";
import { BTN_LIP } from "@/lib/styles";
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

const schema = z.object({
  firstName: z.string().trim().min(1, "First name is required"),
  lastName: z.string().trim().min(1, "Last name is required"),
  neurodiversityProfile: z.array(z.string()),
  bio: z.string(),
  otherNeurodiversity: z.string(),
});
type Values = z.infer<typeof schema>;

const HELP = "text-base text-(--muted-ink)";

export default function Onboarding() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const state = location.state as { userId?: string; userName?: string } | null;
  const userId = user?.id || state?.userId;
  const userName = state?.userName || user?.user_metadata?.full_name?.split(" ")[0] || "there";

  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      firstName: "",
      lastName: "",
      neurodiversityProfile: [],
      bio: "",
      otherNeurodiversity: "",
    },
  });
  const { reset } = form;
  const hasOther = useWatch({ control: form.control, name: "neurodiversityProfile" }).includes(
    "other",
  );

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
          reset({
            firstName: data.first_name || "",
            lastName: data.last_name || "",
            neurodiversityProfile: data.neurodiversity_profile || [],
            bio: data.bio || "",
            otherNeurodiversity: "",
          });
      });
  }, [userId, reset]);

  const submit = async (v: Values) => {
    if (!userId) return toast.error("User ID not found. Please try logging in again.");
    try {
      let profile = [...v.neurodiversityProfile];
      if (profile.includes("other") && v.otherNeurodiversity.trim()) {
        profile = [...profile.filter((x) => x !== "other"), v.otherNeurodiversity.trim()];
      }
      const { error } = await supabase
        .from("profiles")
        .update({
          first_name: v.firstName.trim(),
          last_name: v.lastName.trim(),
          neurodiversity_profile: profile,
          bio: v.bio.trim() || null,
        })
        .eq("id", userId);
      if (error) {
        console.error("Error updating profile:", error);
        return toast.error("Failed to save profile. Please try again.");
      }
      navigate("/courses/my-courses");
    } catch (err) {
      console.error("Onboarding error:", err);
      toast.error("An error occurred. Please try again.");
    }
  };

  return (
    <div className="min-h-screen bg-(--page) p-5 sm:p-6">
      <div className="mx-auto max-w-[70ch]">
        <div className="mb-10">
          <h1 className="mb-3 text-[2rem] max-md:text-[1.75rem]!">
            Welcome to UniqueBrains, {userName}
          </h1>
          <p className={HELP}>Let's set up your profile to get started</p>
        </div>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(submit)} className="flex flex-col gap-12" noValidate>
            <section className="flex flex-col gap-6">
              <div className="flex flex-col gap-2">
                <h2 className="text-[1.25rem]">
                  Your Name <span className="text-(--danger)">*</span>
                </h2>
                <p className={HELP}>
                  Please confirm your first and last name. This will be visible to other users on
                  the platform.
                </p>
              </div>
              <div className="grid grid-cols-2 gap-6 max-sm:grid-cols-1">
                <TextField
                  control={form.control}
                  name="firstName"
                  label="First Name *"
                  placeholder="Enter your first name"
                />
                <TextField
                  control={form.control}
                  name="lastName"
                  label="Last Name *"
                  placeholder="Enter your last name"
                />
              </div>
            </section>

            <section className="flex flex-col gap-6">
              <div className="flex flex-col gap-2">
                <h2 className="text-[1.25rem]">Your Neurodiversity Profile (Optional)</h2>
                <p className={HELP}>
                  Help us personalize your experience by sharing your neurodiversity profile. This
                  is completely optional.
                </p>
              </div>
              <CheckTilesField
                control={form.control}
                name="neurodiversityProfile"
                label=""
                options={OPTIONS}
              />
              {hasOther && (
                <TextField
                  control={form.control}
                  name="otherNeurodiversity"
                  label="Please specify:"
                  placeholder="e.g., Sensory Processing Disorder"
                />
              )}
            </section>

            <section className="flex flex-col gap-6">
              <div className="flex flex-col gap-2">
                <h2 className="text-[1.25rem]">About You</h2>
                <p className={HELP}>
                  Tell us a bit about yourself, your interests, and what you'd like to learn or
                  teach.
                </p>
              </div>
              <TextAreaField
                control={form.control}
                name="bio"
                label=""
                rows={5}
                placeholder="e.g., I love art and music, and I'm excited to explore new learning opportunities..."
              />
            </section>

            <div className="flex justify-end">
              <Button
                type="submit"
                disabled={form.formState.isSubmitting}
                className={`${BTN_LIP.default} max-md:w-full`}
              >
                {form.formState.isSubmitting ? "Saving..." : "Complete Setup"}
              </Button>
            </div>
          </form>
        </Form>
      </div>
    </div>
  );
}
