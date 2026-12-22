import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, RefreshCw, Upload } from "lucide-react";
import { useRef, useState } from "react";
import { useForm, useWatch } from "react-hook-form";

import {
  useCanUsePublicIdentity,
  useSetCommunityHandle,
  useSetCommunityIdentityMode,
  useSuggestHandle,
  useUpdateAvatarKey,
  useUploadPublicIdentityPhoto,
} from "@/apis/communityIdentity";
import { AvatarPickerDialog } from "@/components/AvatarPickerDialog";
import { BrainAvatar } from "@/components/BrainAvatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatIdentityDate, getHandleCooldownEnd } from "@/lib/communityHandle";
import { publicIdentitySchema, type PublicIdentityValues } from "@/schema/profile";
import type { Profile } from "@/types/profile";

export function CommunityIdentityCard({ profile }: { profile: Profile }) {
  const { data: canUsePublic = false } = useCanUsePublicIdentity(profile.id);
  const suggest = useSuggestHandle();
  const setHandle = useSetCommunityHandle();
  const updateAvatar = useUpdateAvatarKey();
  const setIdentityMode = useSetCommunityIdentityMode();
  const uploadPhoto = useUploadPublicIdentityPhoto();

  const [pickerOpen, setPickerOpen] = useState(false);
  const [mode, setMode] = useState<"avatar" | "public">(profile.identity_mode || "avatar");
  const [photoUrl, setPhotoUrl] = useState<string | null>(profile.public_photo_url || null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const publicForm = useForm<PublicIdentityValues>({
    resolver: zodResolver(publicIdentitySchema),
    defaultValues: {
      publicName:
        profile.public_name || `${profile.first_name} ${profile.last_name}`.trim() || "",
    },
  });

  const cooldownEnd = getHandleCooldownEnd(profile.handle_changed_at);
  const inCooldown = !!cooldownEnd && !!profile.identity_confirmed_at;

  const handleNewName = () => {
    suggest.mutate(undefined, {
      onSuccess: (next) => setHandle.mutate(next),
    });
  };

  const handleSelectMode = (nextMode: "avatar" | "public") => {
    setMode(nextMode);
    if (nextMode === "avatar" && profile.identity_mode === "public") {
      setIdentityMode.mutate(
        { mode: "avatar" },
        { onSuccess: () => setPhotoUrl(null) },
      );
    }
  };

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    uploadPhoto.mutate(
      { userId: profile.id, file },
      {
        onSuccess: (url) => {
          setPhotoUrl(url);
          const name = publicForm.getValues("publicName").trim();
          if (name.length >= 2) {
            setIdentityMode.mutate({
              mode: "public",
              publicName: name,
              publicPhotoUrl: url,
            });
          }
        },
      },
    );
  };

  const savePublicIdentity = (values: PublicIdentityValues) => {
    setIdentityMode.mutate({
      mode: "public",
      publicName: values.publicName,
      publicPhotoUrl: photoUrl,
    });
  };

  const watchedPublicName = useWatch({ control: publicForm.control, name: "publicName" });
  const publicInitials = watchedPublicName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || "")
    .join("");

  const avatarSection = (
    <div className="flex flex-col gap-4 rounded-2xl border border-border bg-muted/30 p-4 sm:flex-row sm:items-center">
      <BrainAvatar avatarKey={profile.avatar_key} size="md" />
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-lg font-extrabold">
            {profile.community_handle || "Community member"}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setPickerOpen(true)}
            >
              Change avatar
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={handleNewName}
              disabled={inCooldown}
              isLoading={suggest.isPending || setHandle.isPending}
            >
              <RefreshCw className="size-3.5" />
              New name
            </Button>
          </div>
        </div>
        <p className="text-xs text-muted-foreground">
          {inCooldown && profile.handle_changed_at && cooldownEnd
            ? `You changed your name on ${formatIdentityDate(profile.handle_changed_at)}. You can change it again on ${formatIdentityDate(cooldownEnd)} (once, then every 90 days).`
            : "You can change your name once immediately, then every 90 days."}
        </p>
      </div>
    </div>
  );

  const publicSection = (
    <Form {...publicForm}>
      <form
        onSubmit={publicForm.handleSubmit(savePublicIdentity)}
        className="flex flex-col gap-4"
      >
        <FormField
          control={publicForm.control}
          name="publicName"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="font-bold">Public name</FormLabel>
              <FormControl>
                <Input
                  {...field}
                  placeholder='e.g., "Asha Rao" or "Dr. Asha Rao"'
                  className="max-w-md"
                />
              </FormControl>
              <p className="text-xs text-muted-foreground">
                For example &ldquo;Asha Rao&rdquo; or &ldquo;Dr. Asha Rao&rdquo;. It is not your
                legal name.
              </p>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="flex flex-wrap items-center gap-4">
          <div className="grid size-16 shrink-0 place-items-center overflow-hidden rounded-full border-2 border-edge bg-muted text-lg font-extrabold">
            {photoUrl ? (
              <img
                src={photoUrl}
                alt={watchedPublicName || "Public photo"}
                loading="lazy"
                className="size-full object-cover"
              />
            ) : (
              <span>{publicInitials || "?"}</span>
            )}
          </div>
          <div className="flex flex-col gap-1">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={handlePhotoChange}
            />
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => fileInputRef.current?.click()}
              isLoading={uploadPhoto.isPending}
              className="w-fit"
            >
              <Upload className="size-3.5" />
              Upload a photo
            </Button>
            <p className="text-xs text-muted-foreground">
              JPG, PNG or WebP, up to 2 MB. Cropped to a square. Location data is removed from the
              file.
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <span className="text-sm font-bold">How it looks</span>
          <div className="flex items-start gap-3 rounded-xl border border-border bg-muted/30 p-3">
            <div className="grid size-10 shrink-0 place-items-center overflow-hidden rounded-full border-2 border-edge bg-muted text-sm font-extrabold">
              {photoUrl ? (
                <img
                  src={photoUrl}
                  alt={watchedPublicName || "Public photo"}
                  loading="lazy"
                  className="size-full object-cover"
                />
              ) : (
                <span>{publicInitials || "?"}</span>
              )}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-bold">
                  {watchedPublicName.trim() || "Your public name"}
                </span>
                {profile.is_verified_professional && (
                  <Badge
                    variant="secondary"
                    className="border border-success/40 bg-success/15 text-success"
                  >
                    <CheckCircle2 className="size-3" />
                    Verified professional
                  </Badge>
                )}
              </div>
              <p className="text-sm text-muted-foreground">
                Short, predictable phrases helped, and wait a few seconds for a reply.
              </p>
            </div>
          </div>
        </div>

        <p className="text-xs text-muted-foreground">
          Shown on your instructor page, the team list on care cards, your answers, replies to
          reviews and comments. Switching back to the avatar hides your name and deletes your photo.
          Photos can be reported, and admins can remove them.
        </p>

        <div>
          <Button type="submit" size="sm" isLoading={setIdentityMode.isPending}>
            Save public identity
          </Button>
        </div>
      </form>
    </Form>
  );

  return (
    <Card variant="panel" className="flex flex-col gap-6 py-6">
      <CardHeader>
        <CardTitle className="text-xl">Community identity</CardTitle>
        <CardDescription>
          {canUsePublic
            ? "Choose how you appear in the community. It is one identity, shown everywhere you appear."
            : "This is how other members see you in the community, in reviews and in comments."}
        </CardDescription>
      </CardHeader>

      <CardContent className="flex flex-col gap-4">
        {canUsePublic ? (
          <Tabs
            value={mode}
            onValueChange={(v) => handleSelectMode(v as "avatar" | "public")}
          >
            <TabsList className="grid h-auto w-full grid-cols-2 sm:w-fit">
              <TabsTrigger value="avatar" className="h-auto min-h-10 px-4 py-2 whitespace-normal">
                Avatar and community name
              </TabsTrigger>
              <TabsTrigger value="public" className="h-auto min-h-10 px-4 py-2 whitespace-normal">
                Public name and photo
              </TabsTrigger>
            </TabsList>
            <TabsContent value="avatar" className="mt-4">
              {avatarSection}
            </TabsContent>
            <TabsContent value="public" className="mt-4">
              {publicSection}
            </TabsContent>
          </Tabs>
        ) : (
          avatarSection
        )}
      </CardContent>

      <AvatarPickerDialog
        open={pickerOpen}
        onOpenChange={setPickerOpen}
        initialKey={profile.avatar_key}
        communityHandle={profile.community_handle}
        saving={updateAvatar.isPending}
        onSave={async (key) => {
          await updateAvatar.mutateAsync({ userId: profile.id, avatarKey: key });
        }}
      />
    </Card>
  );
}
