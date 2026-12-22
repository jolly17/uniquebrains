import { Link } from "react-router-dom";

import { useHasPublicProfile } from "@/apis/publicProfile";
import { BrainAvatar } from "@/components/BrainAvatar";
import { authorName } from "@/components/community/format";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";

// top of profile settings: who you are on the site, and whether you have a public profile page
export default function DashboardProfileCard() {
  const { user, profile } = useAuth();
  const isPublic = useHasPublicProfile(user?.id, profile);
  if (!user) return null;

  return (
    <section
      aria-labelledby="my-profile-title"
      className="flex flex-col gap-4 rounded-2xl border-2 border-edge bg-card p-4 sm:flex-row sm:items-center sm:justify-between md:p-6"
    >
      <div className="flex min-w-0 items-center gap-4">
        <BrainAvatar avatarKey={profile?.avatar_key} size="md" decorative />
        <div className="min-w-0">
          <h2 id="my-profile-title" className="m-0 truncate text-xl font-bold">
            {authorName(false, profile)}
          </h2>
          <p className="m-0 text-base text-muted-foreground">
            {isPublic
              ? "Your profile is public. Your name in the community links to it."
              : "Your profile is private. It becomes public when you publish a course or are verified as a professional."}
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