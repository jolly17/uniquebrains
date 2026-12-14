import { useNavigate } from "react-router-dom";
import { toast } from "sonner";

import { useWaitlist } from "@/apis/courses";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";

export function WaitlistButton({ courseId }: { courseId: string }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { waiting, loading, toggle } = useWaitlist(courseId, user?.id);

  const onClick = () => {
    if (!user) return navigate("/login", { state: { from: `/courses/${courseId}` } });
    toggle.mutate(!waiting, {
      onError: () => toast.error("Couldn't update the waitlist. Please try again."),
    });
  };

  return (
    <div className="flex flex-col items-start gap-2">
      <Button size="pill" onClick={onClick} disabled={loading || toggle.isPending}>
        {waiting ? "Leave waitlist" : "Join waitlist"}
      </Button>
      <p role="status" className="text-base text-muted-foreground">
        {waiting
          ? "You're on the list. We'll email you when a spot opens."
          : "This class is full. We can email you when a spot opens."}
      </p>
    </div>
  );
}
