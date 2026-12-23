import { Link } from "react-router-dom";

import { TAP } from "@/lib/styles";
import { cn } from "cn";
import { authorName, type AuthorProfile } from "./format";

// Link to the author's profile only when they explicitly chose "Public name and photo",
// so members using a community avatar stay separate from their real name.
export function AuthorName({
  id,
  anonymous,
  profile,
  className,
}: {
  id?: string | null;
  anonymous?: boolean;
  profile?: AuthorProfile;
  className?: string;
}) {
  const linked = !anonymous && !!id && profile?.identity_mode === "public";
  const name = authorName(anonymous, profile);
  if (!linked) return <strong className={className}>{name}</strong>;
  return (
    <Link
      to={`/profile/${id}`}
      className={cn("font-bold underline underline-offset-4", TAP, className)}
    >
      {name}
    </Link>
  );
}
