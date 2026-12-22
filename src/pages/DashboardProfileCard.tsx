import { Link } from "react-router-dom";

import { BrainAvatar } from "@/components/BrainAvatar";
import { authorName } from "@/components/community/format";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";

// top of profile settings: who you are on the site, and a link to your public profile
export default function DashboardProfileCard() {
  const { user, profile } = useAuth();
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
          <p className="m-0 text-base text-muted-foreground">Your profile is public. Anyone can see it.</p>
        </div>
      </div>
      <Button asChild size="sm" className="self-start sm:self-center">
        <Link to={`/profile/${user.id}`}>View my profile</Link>
      </Button>
    </section>
  );
}