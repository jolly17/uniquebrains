import { User } from "lucide-react";

import { BrainAvatar } from "@/components/BrainAvatar";
import { Avatar, AvatarImage } from "@/components/ui/avatar";
import type { AuthorProfile } from "./format";

export function AuthorAvatar({
  anonymous,
  profile,
}: {
  anonymous?: boolean;
  profile?: AuthorProfile;
}) {
  if (anonymous || !profile) {
    return (
      <span
        aria-hidden="true"
        className="inline-flex size-7 shrink-0 items-center justify-center rounded-full border-2 border-edge bg-muted text-muted-foreground"
      >
        <User className="size-3.5" />
      </span>
    );
  }

  if (profile.is_verified_professional && profile.identity_mode === "public" && profile.public_photo_url) {
    return (
      <Avatar className="size-7 shrink-0 border-2 border-edge">
        <AvatarImage src={profile.public_photo_url} alt="" />
      </Avatar>
    );
  }

  return <BrainAvatar avatarKey={profile.avatar_key} size="xs" decorative />;
}
