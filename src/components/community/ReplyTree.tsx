import { ChevronDown, ChevronRight } from "lucide-react";
import { TAP } from "@/lib/styles";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";

import {
  useCreateAnswer,
  useDeleteAnswer,
  useMarkBest,
  useRemoveAnswerImage,
  useUpdateAnswer,
  useVote,
} from "@/apis/community";
import { useIsMine } from "@/apis/myPosts";
import VerifiedBadge, { ADVICE_DISCLAIMER, VerificationLink } from "@/components/VerifiedBadge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/context/AuthContext";
import { cn } from "cn";
import type { ReplyValues } from "@/schema/community";
import { trackEvent } from "@/utils/analytics";
import { formatLinksInText } from "@/utils/linkFormatter";

import { ConfirmDelete } from "./ConfirmDelete";
import { AuthorAvatar } from "./AuthorAvatar";
import { authorName, timeAgo } from "./format";
import { PostPhoto } from "./PostPhoto";
import { ReportButton } from "./ReportButton";
import { countAll, type TreeNode } from "./replies";
import { ReplyForm } from "./ReplyForm";
import { ShareMenu } from "./ShareMenu";

// past this depth the rail goes away on phones so text keeps its width
const MAX_RAIL_DEPTH = 2;

type Shared = {
  questionId: string;
  isAsker: boolean;
  // false until the migration has run, hides the reply button
  canNest: boolean;
  requireLogin: () => void;
  depth?: number;
};

export function ReplyTree({ nodes, ...shared }: { nodes: TreeNode[] } & Shared) {
  return (
    <div className="space-y-5">
      {nodes.map((n) => (
        <ReplyNode key={n.id} node={n} {...shared} />
      ))}
    </div>
  );
}

function ReplyNode({
  node,
  questionId,
  isAsker,
  canNest,
  requireLogin,
  depth = 0,
}: { node: TreeNode } & Shared) {
  const { user, profile } = useAuth();
  const [open, setOpen] = useState(true);
  const [replying, setReplying] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(node.content);
  const vote = useVote();
  const create = useCreateAnswer();
  const update = useUpdateAnswer();
  const remove = useDeleteAnswer();
  const best = useMarkBest();
  const removePhoto = useRemoveAnswerImage();

  const mine = useIsMine()(node.public_author_id, node.id);
  const hidden = countAll(node);
  const url = `${window.location.origin}${window.location.pathname}#reply-${node.id}`;
  const pro = !node.is_anonymous && !!node.profiles?.is_verified_professional;
  const fail = (msg: string) => ({ onError: () => toast.error(msg) });

  const reply = ({ content, anonymous, image }: ReplyValues, reset: () => void) => {
    if (!user) return requireLogin();
    create.mutate(
      {
        question_id: questionId,
        author_id: user.id,
        content,
        is_anonymous: anonymous,
        parent_id: node.id,
        imageFile: image,
      },
      { onSuccess: () => (reset(), setReplying(false)), ...fail("Failed to post reply") },
    );
  };

  const save = () => {
    if (!draft.trim()) return toast.error("Answer content cannot be empty");
    update.mutate(
      { id: node.id, content: draft.trim() },
      { onSuccess: () => setEditing(false), ...fail("Failed to update answer") },
    );
  };

  useEffect(() => {
    if (pro) trackEvent("professional_answer_viewed");
  }, [pro]);

  return (
    <Collapsible
      open={open}
      onOpenChange={setOpen}
      id={`reply-${node.id}`}
      className="scroll-mt-[var(--site-header-clearance)]"
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-base">
        <CollapsibleTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className="size-7 pointer-coarse:size-11"
            aria-label={open ? "Collapse this branch" : "Expand this branch"}
          >
            {open ? <ChevronDown /> : <ChevronRight />}
          </Button>
        </CollapsibleTrigger>
        <AuthorAvatar anonymous={node.is_anonymous} profile={node.profiles} />
        {pro ? (
          <Link
            to={`/professional/${node.public_author_id}`}
            className={`font-bold underline underline-offset-4 ${TAP}`}
          >
            {authorName(node.is_anonymous, node.profiles)}
          </Link>
        ) : (
          <strong>{authorName(node.is_anonymous, node.profiles)}</strong>
        )}
        {pro && <VerifiedBadge title={node.profiles?.professional_title} />}
        <span className="text-muted-foreground">{timeAgo(node.created_at)}</span>
        {node.is_best_answer && <Badge className="bg-content text-foreground">Best answer</Badge>}
        {!open && (
          <span className="text-muted-foreground">
            {hidden ? `${hidden} more ${hidden === 1 ? "reply" : "replies"}` : "Show reply"}
          </span>
        )}
      </div>

      <CollapsibleContent className="grid grid-cols-[1.75rem_minmax(0,1fr)] items-stretch">
        <CollapsibleTrigger asChild>
          <Button
            type="button"
            aria-label="Collapse this branch"
            variant="ghost"
            className={cn(
              "group relative h-full min-h-full w-7 self-stretch pointer-coarse:after:absolute pointer-coarse:after:-inset-x-2 pointer-coarse:after:inset-y-0 shrink-0 rounded-none px-0 py-1 focus-visible:ring-2",
              depth >= MAX_RAIL_DEPTH && "max-sm:hidden",
            )}
          >
            <span className="mx-auto block h-full min-h-6 w-0.5 rounded-full bg-border transition-colors group-hover:bg-foreground/70" />
          </Button>
        </CollapsibleTrigger>

        <div
          className={cn(
            "min-w-0 space-y-3 pt-2 pb-1 pl-2",
            pro && "rounded-xl border border-content bg-content/15 px-3.5 py-2.5",
          )}
        >
          {editing ? (
            <div className="space-y-3">
              <Textarea
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                rows={5}
                aria-label="Edit your answer"
                className="bg-card text-base md:text-base"
              />
              <div className="flex gap-4">
                <Button className="text-base" variant="text" onClick={save}>
                  Save
                </Button>
                <Button className="text-base" variant="text" onClick={() => setEditing(false)}>
                  Cancel
                </Button>
              </div>
            </div>
          ) : (
            <p className="text-lg leading-relaxed break-words whitespace-pre-wrap">
              {formatLinksInText(node.content, "font-bold underline underline-offset-4")}
            </p>
          )}

          {pro && (
            <p className="text-base text-muted-foreground">
              {ADVICE_DISCLAIMER} <VerificationLink />
            </p>
          )}

          {node.image_url && (
            <PostPhoto
              src={node.image_url}
              alt={`Photo added by ${authorName(node.is_anonymous, node.profiles)}`}
            />
          )}

          <div className="flex flex-wrap items-center gap-1.5 text-sm">
            {canNest && (
              <Action onClick={() => (user ? setReplying((r) => !r) : requireLogin())}>
                Reply
              </Action>
            )}
            <Action
              onClick={() =>
                user
                  ? vote.mutate({ kind: "answer", id: node.id }, fail("Failed to vote on answer"))
                  : requireLogin()
              }
            >
              Like ({node.vote_count})
            </Action>
            <ShareMenu
              url={url}
              text="Check out this reply"
              type="reply"
              className="h-8 rounded-full px-3 text-sm font-semibold text-muted-foreground no-underline hover:bg-muted hover:text-foreground"
            />
            <ReportButton kind="answer" targetId={node.id} />
            {isAsker && !node.is_best_answer && (
              <Action
                onClick={() =>
                  best.mutate({ questionId, answerId: node.id }, fail("Failed to mark best answer"))
                }
              >
                Mark as best answer
              </Action>
            )}
            {mine && !editing && (
              <>
                <Action onClick={() => (setDraft(node.content), setEditing(true))}>Edit</Action>
                <ConfirmDelete
                  what="answer"
                  onConfirm={() => remove.mutate(node.id, fail("Failed to delete answer"))}
                >
                  <Action>Delete</Action>
                </ConfirmDelete>
              </>
            )}
            {profile?.role === "admin" && node.image_url && (
              <ConfirmDelete
                what="photo"
                onConfirm={() =>
                  removePhoto.mutate(
                    { id: node.id, url: node.image_url! },
                    fail("Failed to remove photo"),
                  )
                }
              >
                <Action>Remove photo</Action>
              </ConfirmDelete>
            )}
          </div>

          {replying && (
            <ReplyForm
              label={`Reply to ${authorName(node.is_anonymous, node.profiles)}`}
              pending={create.isPending}
              onSubmit={reply}
              onCancel={() => setReplying(false)}
            />
          )}

          {node.children.length > 0 && (
            <ReplyTree
              nodes={node.children}
              questionId={questionId}
              isAsker={isAsker}
              canNest={canNest}
              requireLogin={requireLogin}
              depth={depth + 1}
            />
          )}
        </div>
      </CollapsibleContent>
    </Collapsible>
  );
}

function Action({
  asLink,
  href,
  ...props
}: { asLink?: boolean; href?: string } & React.ComponentProps<typeof Button>) {
  const cls =
    "h-8 rounded-full px-3 text-sm font-semibold text-muted-foreground no-underline hover:bg-muted hover:text-foreground";
  return asLink ? (
    <Button asChild variant="ghost" size="sm" className={cls}>
      <a href={href}>{props.children}</a>
    </Button>
  ) : (
    <Button variant="ghost" size="sm" className={cls} {...props} />
  );
}
