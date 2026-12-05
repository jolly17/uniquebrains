import { Button } from "@/components/ui/button";
import { BTN_LIP } from "@/lib/styles";
import { cn } from "@/lib/utils";
import { Empty, EmptyContent, EmptyHeader, EmptyTitle } from "@/components/ui/empty";

type Props = {
  message?: string;
  onRetry?: () => void;
};

export default function ErrorState({ message = "Something went wrong", onRetry }: Props) {
  return (
    <Empty className="min-h-[300px]">
      <EmptyHeader>
        <EmptyTitle className="text-[1.1rem]">{message}</EmptyTitle>
      </EmptyHeader>
      {onRetry && (
        <EmptyContent>
          <Button
            type="button"
            size="lg"
            onClick={onRetry}
            className={cn(BTN_LIP.default, BTN_LIP.lg)}
          >
            Try again
          </Button>
        </EmptyContent>
      )}
    </Empty>
  );
}
