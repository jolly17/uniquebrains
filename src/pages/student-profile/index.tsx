import { zodResolver } from "@hookform/resolvers/zod";
import { useMemo, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { Link, useSearchParams } from "react-router-dom";
import { toast } from "sonner";

import { useUpdateProfile } from "@/apis/profile";
import { BrainAvatar } from "@/components/BrainAvatar";
import { PageContainer, PageDescription, PageHeader, PageTitle } from "@/components/page";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Form } from "@/components/ui/form";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/context/AuthContext";
import { profileSchema, type ProfileValues } from "@/schema/profile";

import { InstructorAboutCard, StudentAboutCard } from "./components/about-card";
import { ChangePasswordCard } from "./components/change-password-card";
import { CommunityIdentityCard } from "./components/community-identity-card";
import { DeleteAccountCard } from "./components/delete-account-card";
import { PersonalInfoCard } from "./components/personal-info-card";
import { UniqueMindCard } from "./components/unique-mind-card";
import { TRACKED } from "./constants";
import { swapOther } from "./utils";

export default function StudentProfile({ embedded = false }: { embedded?: boolean } = {}) {
  const { user, profile } = useAuth();
  const [searchParams] = useSearchParams();
  const update = useUpdateProfile();
  const defaultTab = searchParams.get("tab") === "account" ? "account" : "profile";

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

  const isInstructor = profile?.role === "instructor";
  const fullName = `${original.firstName} ${original.lastName}`.trim();
  const initials = (original.firstName[0] || original.email[0] || "?").toUpperCase();

  return (
    <PageContainer narrow className={embedded ? "pt-6 md:pt-6" : undefined}>
      {!embedded && (
        <PageHeader>
          <div className="flex min-w-0 items-center gap-4">
            {profile?.identity_mode === "public" && profile.public_photo_url ? (
              <Avatar className="size-16 border-2 border-edge text-xl">
                <AvatarImage src={profile.public_photo_url} alt={profile.public_name || fullName} />
                <AvatarFallback className="bg-primary font-bold text-primary-foreground">
                  {initials}
                </AvatarFallback>
              </Avatar>
            ) : (
              <BrainAvatar avatarKey={profile?.avatar_key} size="md" />
            )}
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
            <Link to="/dashboard/courses">My courses</Link>
          </Button>
        </PageHeader>
      )}

      <Tabs defaultValue={defaultTab}>
        <TabsList className="h-auto w-full justify-start sm:w-fit">
          <TabsTrigger value="profile" className="h-10 flex-1 px-4 text-base sm:flex-none">
            Profile
          </TabsTrigger>
          <TabsTrigger value="account" className="h-10 flex-1 px-4 text-base sm:flex-none">
            Account
          </TabsTrigger>
        </TabsList>

        <TabsContent value="profile" className="mt-4 flex flex-col gap-6">
          {profile && <CommunityIdentityCard profile={profile} />}
          <Form {...form}>
            <form onSubmit={form.handleSubmit(save)} className="flex flex-col gap-6">
              <PersonalInfoCard control={form.control} isInstructor={isInstructor} />

              {isInstructor ? (
                <InstructorAboutCard
                  control={form.control}
                  showOther={current.expertise.includes("other")}
                />
              ) : (
                <StudentAboutCard
                  control={form.control}
                  showOther={current.interests.includes("other")}
                />
              )}

              <UniqueMindCard control={form.control} isInstructor={isInstructor} />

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
          {embedded && (
            <p className="m-0 text-base text-muted-foreground">
              Delete account is under the <strong>Account</strong> tab above.
            </p>
          )}
        </TabsContent>

        <TabsContent value="account" className="mt-4 flex flex-col gap-6">
          <ChangePasswordCard user={user} />
          <DeleteAccountCard user={user} />
        </TabsContent>
      </Tabs>
    </PageContainer>
  );
}
