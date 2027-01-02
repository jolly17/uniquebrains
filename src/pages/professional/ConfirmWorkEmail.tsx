import { useEffect, useRef } from "react";
import { AlertCircle, CheckCircle2, LoaderCircle } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";

import { useConfirmWorkEmail } from "@/apis/professional";
import SEO from "@/components/SEO";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { HEADING } from "@/lib/styles";

export default function ConfirmWorkEmail() {
  const [params] = useSearchParams();
  const token = params.get("token")?.trim() ?? "";
  const confirm = useConfirmWorkEmail();
  const triggered = useRef(false);

  useEffect(() => {
    if (!token || triggered.current) return;
    triggered.current = true;
    confirm.mutate(token);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  return (
    <div className="mx-auto max-w-xl px-4 py-14 sm:px-6">
      <SEO title="Confirm work email | UniqueBrains" noindex />
      <Card variant="panel">
        <CardContent className="space-y-5 p-6 sm:p-8">
          {!token ? (
            <>
              <div className="flex items-start gap-3">
                <AlertCircle className="mt-1 size-6 shrink-0 text-destructive" aria-hidden="true" />
                <div>
                  <h1 className={HEADING}>Invalid confirmation link</h1>
                  <p className="mt-2 text-sm text-muted-foreground">
                    This link is missing a confirmation token. Open the link directly from your work
                    email, or request a new one.
                  </p>
                </div>
              </div>
              <Button asChild size="pill" className="h-auto text-center whitespace-normal">
                <Link to="/professional/apply">Go to professional application</Link>
              </Button>
            </>
          ) : confirm.isPending ? (
            <div className="flex items-center gap-3 py-4">
              <LoaderCircle className="size-6 animate-spin text-primary" aria-hidden="true" />
              <div>
                <h1 className="text-xl font-bold">Confirming your work email...</h1>
                <p className="text-sm text-muted-foreground">This only takes a moment.</p>
              </div>
            </div>
          ) : confirm.isError ? (
            <>
              <div className="flex items-start gap-3">
                <AlertCircle className="mt-1 size-6 shrink-0 text-destructive" aria-hidden="true" />
                <div>
                  <h1 className="text-2xl font-bold">Link expired or already used</h1>
                  <p className="mt-2 text-sm text-muted-foreground">
                    Work email links expire after 24 hours. You can request a fresh link or let an
                    admin review your connection manually.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-4 pt-2">
                <Button asChild size="pill">
                  <Link to="/professional/apply">Back to application</Link>
                </Button>
                <Link to="/care" className="text-sm font-bold underline underline-offset-4">
                  Browse care directory
                </Link>
              </div>
            </>
          ) : (
            <>
              <div className="flex items-start gap-3">
                <CheckCircle2 className="mt-1 size-6 shrink-0 text-success" aria-hidden="true" />
                <div>
                  <h1 className="text-2xl font-bold">Work email confirmed</h1>
                  <p className="mt-2 text-sm text-muted-foreground">
                    Your connection to the practice domain is verified. Our team will finish
                    checking your credentials if they are still under review.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-4 pt-2">
                <Button asChild size="pill">
                  <Link to="/community">Go to community</Link>
                </Button>
                <Link to="/care" className="text-sm font-bold underline underline-offset-4">
                  Browse care directory
                </Link>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
