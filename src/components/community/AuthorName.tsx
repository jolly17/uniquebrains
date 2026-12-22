import { Link } from "react-router-dom";

import { useHasPublicProfile } from "@/apis/publicProfile";
import { TAP } from "@/lib/styles";
import { cn } from "cn";
import { authorName, type AuthorProfile } from "./format";

// an author's name, as a link to their profile when that profile is public. Anonymous posts never link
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
  const linked = useHasPublicProfile(anonymous ? null : id, profile);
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
