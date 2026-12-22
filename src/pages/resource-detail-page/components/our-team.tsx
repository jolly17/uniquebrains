import { Link } from "react-router-dom";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { TAP } from "@/lib/styles";
import type { CareMember } from "@/services/professionalService";
import { cn } from "cn";

export function OurTeam({ members }: { members: CareMember[] }) {
  if (!members.length) return null;

  return (
    <Card variant="panel" className="p-5 sm:p-6">
      <h2 className="mb-4 text-xl font-bold">Our team</h2>
      <ul className="flex flex-col gap-3">
        {members.map((m) => {
          const first = m.profiles?.first_name ?? "";
          const last = m.profiles?.last_name ?? "";
          const name = `${first} ${last}`.trim() || "Team member";
          const initials = `${first[0] ?? ""}${last[0] ?? ""}`.toUpperCase() || "?";

          return (
            <li key={m.id} className="flex items-center gap-3">
              <Avatar className="size-10 shrink-0 border-2 border-edge">
                <AvatarImage src={m.profiles?.avatar_url ?? undefined} alt="" />
                <AvatarFallback className="bg-muted text-sm font-bold">{initials}</AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    to={`/instructor/${m.user_id}`}
                    className={cn(
                      "max-w-full font-semibold text-primary underline-offset-4 hover:underline",
                      TAP,
                    )}
                  >
                    <span className="truncate">{name}</span>
                  </Link>
                  <Badge variant="secondary" className="text-xs">
                    {m.role === "owner" ? "Owner" : "Practitioner"}
                  </Badge>
                </div>
                {m.profiles?.professional_title && (
                  <p className="truncate text-sm text-muted-foreground">
                    {m.profiles.professional_title}
                  </p>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
