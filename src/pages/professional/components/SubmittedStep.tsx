import { CheckCircle2, Clock, MailCheck, MessageSquare } from "lucide-react";
import { Link } from "react-router-dom";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

export function SubmittedStep({
  practiceName,
  emailSent,
}: {
  practiceName: string;
  emailSent: boolean;
}) {
  return (
    <div className="space-y-6">
      <div className="flex items-start gap-3">
        <CheckCircle2 className="mt-1 size-6 shrink-0 text-success" aria-hidden="true" />
        <div>
          <h2 className="text-xl font-bold">Application submitted</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            We received your request for <strong className="text-foreground">{practiceName}</strong>.
          </p>
        </div>
      </div>

      {emailSent && (
        <Alert className="border-success/50 bg-success/10">
          <MailCheck className="mt-0.5 size-4 shrink-0 text-success" aria-hidden="true" />
          <div className="space-y-1">
            <p className="text-sm font-bold">Check your work inbox</p>
            <p className="text-sm text-muted-foreground">
              We sent a 24-hour confirmation link to your work email. Click it to confirm your
              connection to this practice.
            </p>
          </div>
        </Alert>
      )}

      <div className="rounded-xl border border-border bg-background p-4">
        <h3 className="text-sm font-bold text-foreground">What happens next</h3>
        <ol className="mt-3 space-y-3 text-sm">
          <li className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" aria-hidden="true" />
            <div>
              <p className="font-medium text-foreground">Practice &amp; credentials received</p>
              <p className="text-muted-foreground">Your details are queued for review.</p>
            </div>
          </li>
          <li className="flex items-start gap-3">
            <Clock className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
            <div>
              <p className="font-medium text-foreground">Admin &amp; licence check (usually 3 working days)</p>
              <p className="text-muted-foreground">
                A UniqueBrains admin reviews your licence and practice link, then notifies you by
                email.
              </p>
            </div>
          </li>
          <li className="flex items-start gap-3">
            <MessageSquare className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            <div>
              <p className="font-medium text-foreground">Answer community questions right away</p>
              <p className="text-muted-foreground">
                While your verification is pending, you can already join discussions and help
                families in the community. Your Verified professional badge will appear automatically
                once approved.
              </p>
            </div>
          </li>
        </ol>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
        <Link to="/care" className="text-sm font-bold underline underline-offset-4">
          Browse care directory
        </Link>
        <Button asChild size="pill">
          <Link to="/community">Answer community questions</Link>
        </Button>
      </div>
    </div>
  );
}
