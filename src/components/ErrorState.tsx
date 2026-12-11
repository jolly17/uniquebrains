import { AlertCircle } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

type Props = {
  message?: string;
  onRetry?: () => void;
};

export default function ErrorState({ message = "Something went wrong", onRetry }: Props) {
  return (
    <div className="flex min-h-[300px] items-center justify-center px-4 py-12">
      <Card className="w-full max-w-md border-border shadow-sm">
        <CardContent className="flex flex-col items-center p-8 text-center">
        <AlertCircle aria-hidden="true" className="mb-4 size-10 text-destructive" />
        <h3 className="mb-6 text-lg font-semibold text-foreground">{message}</h3>
        {onRetry && (
          <Button type="button" onClick={onRetry}>
            Try Again
          </Button>
        )}
        </CardContent>
      </Card>
    </div>
  );
}
