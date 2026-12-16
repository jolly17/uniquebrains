import { Link } from "react-router-dom";

import { type useQuestion } from "@/apis/community";
import { ConfirmDelete } from "@/components/community/ConfirmDelete";
import { authorName, timeAgo } from "@/components/community/format";
import { ImportedNotice } from "@/components/community/ImportedNotice";
import { PostPhoto } from "@/components/community/PostPhoto";
import { reportLink } from "@/components/community/replies";
import { ShareMenu } from "@/components/community/ShareMenu";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { TAP, TEXT_LINK } from "@/lib/styles";
import { cn } from "@/lib/utils";

export function QuestionArticle({
  q,
  slug,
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
  slug: string;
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
      <Link to={`/community/${slug}`} className={cn(TEXT_LINK, TAP, "text-base")}>
        {q.topics?.name}
      </Link>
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
      <div className="mt-3 flex flex-wrap items-center gap-x-4 text-base text-muted-foreground">
        <strong className="text-foreground">
          Asked by {authorName(q.is_anonymous, q.profiles)}
        </strong>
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

      <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-base">
        <Button variant="text" className="text-base" onClick={onVote}>
          Like ({q.vote_count})
        </Button>
        <ShareMenu url={url} text={q.title} type="question" />
        <Button asChild variant="text" className="text-base">
          <a href={reportLink(url)}>Report</a>
        </Button>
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
