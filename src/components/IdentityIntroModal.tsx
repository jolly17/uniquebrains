import { RefreshCw } from "lucide-react";
import { useState } from "react";
import { useLocation } from "react-router-dom";

import { useConfirmCommunityIdentity, useSuggestHandle } from "@/apis/communityIdentity";
import { AvatarPickerDialog } from "@/components/AvatarPickerDialog";
import { BrainAvatar } from "@/components/BrainAvatar";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useAuth } from "@/context/AuthContext";
import { DEFAULT_AVATAR_KEY } from "@/lib/brainAvatar";

const SUPPRESSED_PATHS = [
  "/onboarding",
  "/auth/callback",
  "/login",
  "/register",
  "/forgot-password",
  "/auth/reset-password",
  "/unsubscribe",
];

export function IdentityIntroModal() {
  const { user, profile, loading } = useAuth();
  const { pathname } = useLocation();
  const confirm = useConfirmCommunityIdentity();
  const suggest = useSuggestHandle();

  const [customHandle, setCustomHandle] = useState<string | null>(null);
  const [customAvatar, setCustomAvatar] = useState<string | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);

  const draftHandle = customHandle ?? (profile?.community_handle || "");
  const draftAvatar = customAvatar ?? (profile?.avatar_key || DEFAULT_AVATAR_KEY);

  const shouldShow =
    !loading &&
    !!user &&
    !!profile &&
    !profile.identity_confirmed_at &&
    !SUPPRESSED_PATHS.some((p) => pathname.startsWith(p));

  if (!shouldShow) return null;

  const handleReroll = () => {
    suggest.mutate(undefined, {
      onSuccess: (next) => setCustomHandle(next),
    });
  };

  const handleConfirm = () => {
    confirm.mutate({
      handle: draftHandle || profile.community_handle,
      avatarKey: draftAvatar,
    });
  };

  return (
    <>
      <Dialog open={!pickerOpen} onOpenChange={() => {}}>
        <DialogContent
          showCloseButton={false}
          onEscapeKeyDown={(e) => e.preventDefault()}
          onPointerDownOutside={(e) => e.preventDefault()}
          className="text-center sm:max-w-md"
        >
          <div className="flex flex-col items-center gap-3">
            <BrainAvatar avatarKey={draftAvatar} size="lg" />
            <span className="rounded-full border-2 border-edge bg-muted/40 px-4 py-1 text-base font-extrabold">
              {draftHandle || profile.community_handle}
            </span>
          </div>

          <DialogHeader className="text-center sm:text-center">
            <DialogTitle className="text-2xl font-extrabold">
              Meet your new community name
            </DialogTitle>
            <DialogDescription className="text-sm sm:text-base">
              Other members now see{" "}
              <strong className="text-foreground">{draftHandle || profile.community_handle}</strong>{" "}
              instead of your real name. Your real name and photo are no longer shown in the
              community. You can change this in your profile.
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-col items-center gap-3 pt-1">
            <Button
              type="button"
              size="pill"
              onClick={handleConfirm}
              isLoading={confirm.isPending}
              className="w-full sm:w-auto"
            >
              Looks good
            </Button>
            <div className="flex flex-wrap items-center justify-center gap-4">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={handleReroll}
                isLoading={suggest.isPending}
              >
                <RefreshCw className="size-3.5" />
                Another name
              </Button>
              <Button type="button" variant="text" onClick={() => setPickerOpen(true)}>
                Change avatar
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <AvatarPickerDialog
        open={pickerOpen}
        onOpenChange={setPickerOpen}
        initialKey={draftAvatar}
        communityHandle={draftHandle || profile.community_handle}
        onSave={(key) => setCustomAvatar(key)}
      />
    </>
  );
}
