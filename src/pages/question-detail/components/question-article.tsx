import { ThumbsUp } from "lucide-react";

import { type useQuestion } from "@/apis/community";
import { AuthorAvatar } from "@/components/community/AuthorAvatar";
import { AuthorName } from "@/components/community/AuthorName";
import { ConfirmDelete } from "@/components/community/ConfirmDelete";
import { authorName, timeAgo } from "@/components/community/format";
import { ImportedNotice } from "@/components/community/ImportedNotice";
import { PostPhoto } from "@/components/community/PostPhoto";
import { ReportButton } from "@/components/community/ReportButton";
import { ShareMenu } from "@/components/community/ShareMenu";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function QuestionArticle({
  q,
  url,
  isAsker,
  editing,
  setEditing,
  title,
  setTitle,
  saveTitle,
  onVote,
  onDelete,
  onRemovePhoto,
}: {
  q: NonNullable<ReturnType<typeof useQuestion>["data"]>;
  url: string;
  isAsker: boolean;
  editing: boolean;
  setEditing: (editing: boolean) => void;
  title: string;
  setTitle: (title: string) => void;
  saveTitle: () => void;
  onVote: () => void;
  onDelete: () => void;
  // only passed to admins
  onRemovePhoto?: () => void;
}) {
  return (
    <article>
      {editing ? (
        <div className="mt-3 space-y-3">
          <Input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={300}
            aria-label="Question title"
            className="h-12 text-xl md:text-xl"
          />
          <div className="flex gap-4">
            <Button variant="text" className="text-base" onClick={saveTitle}>
              Save
            </Button>
            <Button variant="text" className="text-base" onClick={() => setEditing(false)}>
              Cancel
            </Button>
          </div>
        </div>
      ) : (
        <h1 className="mt-2 text-2xl leading-tight font-bold text-balance break-words sm:text-3xl md:text-4xl">
          {q.title}
        </h1>
      )}
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-base text-muted-foreground">
        <span className="inline-flex items-center gap-2">
          <AuthorAvatar anonymous={q.is_anonymous} profile={q.profiles} />
          <span className="text-foreground">
            Asked by{" "}
            <AuthorName id={q.public_author_id} anonymous={q.is_anonymous} profile={q.profiles} />
          </span>
        </span>
        <span>{timeAgo(q.created_at)}</span>
        <span>{q.view_count} views</span>
      </div>

      {q.is_imported && (
        <div className="mt-5">
          <ImportedNotice />
        </div>
      )}

      {q.image_url && (
        <div className="mt-5">
          <PostPhoto
            src={q.image_url}
            alt={`Photo added by ${authorName(q.is_anonymous, q.profiles)}`}
          />
        </div>
      )}

      <div className="mt-6 flex flex-wrap items-center gap-2.5 border-b border-border/60 pb-6 text-base">
        <Button
          variant="outline"
          size="pill"
          className="h-9 gap-1.5 border-border bg-card px-4 text-sm shadow-xs hover:bg-muted"
          onClick={onVote}
        >
          <ThumbsUp className="size-3.5" aria-hidden="true" />
          Like ({q.vote_count})
        </Button>
        <ShareMenu url={url} text={q.title} type="question" variant="pill" className="h-9 px-4 text-sm" />
        <ReportButton kind="question" targetId={q.id} />
        {q.image_url && onRemovePhoto && (
          <ConfirmDelete what="photo" onConfirm={onRemovePhoto}>
            <Button variant="text" className="text-base">
              Remove photo
            </Button>
          </ConfirmDelete>
        )}
        {isAsker && !editing && (
          <>
            <Button
              variant="text"
              className="text-base"
              onClick={() => (setTitle(q.title), setEditing(true))}
            >
              Edit title
            </Button>
            <ConfirmDelete what="question" onConfirm={onDelete}>
              <Button variant="text" className="text-base">
                Delete
              </Button>
            </ConfirmDelete>
          </>
        )}
      </div>
    </article>
  );
}
