import { Link } from "react-router-dom";

import { useHasPublicProfile } from "@/apis/publicProfile";
import { BrainAvatar } from "@/components/BrainAvatar";
import { authorName } from "@/components/community/format";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";

// top of profile settings: who you are on the site, and whether you have a public profile page
export default function DashboardProfileCard() {
  const { user, profile } = useAuth();
  const isPublic = useHasPublicProfile(user?.id, profile);
  if (!user) return null;

  const publicMode = profile?.identity_mode === "public";
  const displayName = authorName(false, profile);
  const initials = displayName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || "")
    .join("");

  return (
    <section
      aria-labelledby="my-profile-title"
      className="flex flex-col gap-4 rounded-2xl border-2 border-edge bg-card p-4 sm:flex-row sm:items-center sm:justify-between md:p-6"
    >
      <div className="flex min-w-0 items-center gap-4">
        {publicMode && profile?.public_photo_url ? (
          <Avatar className="size-16 shrink-0 border-2 border-edge text-xl">
            <AvatarImage src={profile.public_photo_url} alt={displayName} />
            <AvatarFallback className="bg-primary font-bold text-primary-foreground">
              {initials || "?"}
            </AvatarFallback>
          </Avatar>
        ) : (
          <BrainAvatar avatarKey={profile?.avatar_key} size="md" decorative />
        )}
        <div className="min-w-0">
          <h2 id="my-profile-title" className="m-0 truncate text-xl font-bold">
            {displayName}
          </h2>
          <p className="m-0 text-base text-muted-foreground">
            {!isPublic
              ? "Your profile is private. It becomes public when you publish a course or are verified as a professional."
              : publicMode
                ? "Your profile is public, and your name in the community links to it."
                : "Your profile is public for your courses and listings. Your community name stays separate while you use an avatar."}
          </p>
        </div>
      </div>
      {isPublic && (
        <Button asChild size="sm" className="self-start sm:self-center">
          <Link to={`/profile/${user.id}`}>View my profile</Link>
        </Button>
      )}
    </section>
  );
}
