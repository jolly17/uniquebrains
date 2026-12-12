import graduationCap from "@iconify-icons/fluent-emoji-flat/graduation-cap";
import teacher from "@iconify-icons/fluent-emoji-flat/teacher";

import Emoji from "@/components/Emoji";
import { Button } from "@/components/ui/button";
import { cardVariants } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export type Role = "student" | "instructor";

const ROLES = [
  { id: "student", icon: graduationCap, title: "Student", blurb: "Enroll in courses and learn" },
  { id: "instructor", icon: teacher, title: "Instructor", blurb: "Teach and inspire" },
] as const;

// shared by sign up and the role page google users land on
export function RolePicker({ value, onChange }: { value: Role; onChange: (r: Role) => void }) {
  return (
    <div className="flex flex-col gap-4">
      {ROLES.map((r) => (
        <Button
          key={r.id}
          type="button"
          variant="outline"
          aria-pressed={value === r.id}
          onClick={() => onChange(r.id)}
          className={cn(
            cardVariants({ variant: "panel" }),
            "flex h-auto items-center gap-4 px-5 py-4 text-left whitespace-normal",
            value === r.id && "bg-join",
          )}
        >
          <Emoji icon={r.icon} size={48} />
          <span className="flex flex-1 flex-col">
            <strong className="text-xl">{r.title}</strong>
            <span className="text-base font-normal text-muted-foreground">{r.blurb}</span>
          </span>
          <span
            aria-hidden
            className={cn(
              "size-6 shrink-0 rounded-full border-2 border-edge",
              value === r.id && "bg-foreground",
            )}
          />
        </Button>
      ))}
    </div>
  );
}
