import { useSearchParams } from "react-router-dom";

import { useUnsubscribe } from "@/apis/notifications";
import SEO from "@/components/SEO";
import { PageContainer, PageDescription, PageHeader, PageTitle } from "@/components/page";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

export default function Unsubscribe() {
  const token = useSearchParams()[0].get("token");
  const unsubscribe = useUnsubscribe();

  return (
    <PageContainer>
      <SEO title="Email preferences | UniqueBrains" noindex />
      <PageHeader>
        <PageTitle>Stop these emails</PageTitle>
        <PageDescription>
          You'll still see these in the bell. You can change this any time in your notification
          settings.
        </PageDescription>
      </PageHeader>
      {!token ? (
        <Alert variant="destructive">This link is not valid.</Alert>
      ) : unsubscribe.isSuccess ? (
        <p className="text-lg font-bold">Done. We will not send these emails any more.</p>
      ) : (
        <div className="flex flex-col items-start gap-3">
          <Button
            type="button"
            disabled={unsubscribe.isPending}
            onClick={() => unsubscribe.mutate(token)}
          >
            {unsubscribe.isPending ? "Working..." : "Stop these emails"}
          </Button>
          {unsubscribe.isError && (
            <Alert variant="destructive">This link is not valid or something went wrong.</Alert>
          )}
        </div>
      )}
    </PageContainer>
  );
}
