import { type ComponentProps } from "react";

import { ReplyForm } from "@/components/community/ReplyForm";
import { Button } from "@/components/ui/button";
import { CARD } from "@/lib/styles";
import { cn } from "@/lib/utils";

export function AnswerBox({
  signedIn,
  pending,
  onSubmit,
  requireLogin,
}: {
  signedIn: boolean;
  pending: boolean;
  onSubmit: ComponentProps<typeof ReplyForm>["onSubmit"];
  requireLogin: () => void;
}) {
  return (
    <section className={cn(CARD, "mt-12 p-6")}>
      <h2 className="mb-4 text-xl font-bold">Your answer</h2>
      {signedIn ? (
        <ReplyForm
          label="Your answer"
          rows={6}
          placeholder="Share your knowledge and help others..."
          submitLabel="Post answer"
          pending={pending}
          onSubmit={onSubmit}
        />
      ) : (
        <p className="text-base">
          Please{" "}
          <Button type="button" variant="link" onClick={requireLogin}>
            log in
          </Button>{" "}
          to answer this question.
        </p>
      )}
    </section>
  );
}
