import { useMutation } from "@tanstack/react-query";
import { Download, ExternalLink, FileText, Link2 } from "lucide-react";
import type { ReactNode } from "react";
import { toast } from "sonner";

import { useResources } from "@/apis/resources";
import ErrorState from "@/components/ErrorState";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { HEADING } from "@/lib/styles";
import { cn } from "@/lib/utils";
import { fileName, getCourseFileUrl, openCourseFile } from "@/services/courseFileService";
import type { Resource } from "@/services/resourceService";

function useFileLinks(path: string) {
  const view = useMutation({
    mutationFn: () => openCourseFile(path),
    onError: (error) => toast.error(error.message),
  });
  const download = useMutation({
    mutationFn: async () => {
      const url = await getCourseFileUrl(path);
      // makes storage send it as an attachment, so the page stays put
      window.location.assign(`${url}&download=${encodeURIComponent(fileName(path))}`);
    },
    onError: (error) => toast.error(error.message),
  });

  return {
    opening: view.isPending,
    downloading: download.isPending,
    open: () => view.mutate(),
    download: () => download.mutate(),
  };
}

function FileActions({ path, title }: { path: string; title: string }) {
  const file = useFileLinks(path);
  return (
    <>
      <Button
        type="button"
        variant="outline"
        onClick={file.open}
        isLoading={file.opening}
        aria-label={`Open ${title} in a new tab`}
      >
        {!file.opening && <ExternalLink aria-hidden="true" />}
        Open
      </Button>
      <Button
        type="button"
        variant="outline"
        onClick={file.download}
        isLoading={file.downloading}
        aria-label={`Download ${title}`}
      >
        {!file.downloading && <Download aria-hidden="true" />}
        Download
      </Button>
    </>
  );
}

function meta(r: Resource) {
  const added = new Date(r.created_at).toLocaleDateString("en-US", { dateStyle: "medium" });
  if (!r.file_url)
    return `Link · ${r.link_url?.replace(/^https?:\/\//i, "").split("/")[0]} · ${added}`;
  const size = r.file_size ?? 0;
  const [value, unit] = size < 1024 * 1024 ? [size / 1024, "KB"] : [size / 1024 / 1024, "MB"];
  return `File${size ? ` · ${value.toFixed(value < 10 ? 1 : 0)} ${unit}` : ""} · ${added}`;
}

function ResourceItem({ resource, extra }: { resource: Resource; extra?: ReactNode }) {
  const Icon = resource.file_url ? FileText : Link2;
  return (
    <li className="flex min-w-0 flex-col gap-3 rounded-xl border p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 gap-3">
        <Icon aria-hidden="true" className="mt-1 size-5 shrink-0 text-muted-foreground" />
        <div className="min-w-0 break-words">
          <h3 className="m-0 text-lg font-bold">{resource.title}</h3>
          {resource.description && (
            <p className="m-0 whitespace-pre-line">{resource.description}</p>
          )}
          <p className="m-0 text-sm text-muted-foreground">{meta(resource)}</p>
        </div>
      </div>
      <div className="flex shrink-0 flex-wrap gap-2">
        {resource.file_url ? (
          <FileActions path={resource.file_url} title={resource.title} />
        ) : (
          /^https?:\/\//i.test(resource.link_url ?? "") && (
            <Button asChild variant="outline">
              <a
                href={resource.link_url!}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Open ${resource.title} in a new tab`}
              >
                <ExternalLink aria-hidden="true" />
                Open
              </a>
            </Button>
          )
        )}
        {extra}
      </div>
    </li>
  );
}

export function ResourceList({
  courseId,
  emptyText,
  action,
  itemAction,
}: {
  courseId: string;
  emptyText: string;
  action?: ReactNode;
  itemAction?: (resource: Resource) => ReactNode;
}) {
  const { data, isPending, refetch } = useResources(courseId);

  return (
    <Card variant="panel" className="p-4 sm:p-6">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h2 className={cn(HEADING, "text-2xl")}>Resources</h2>
        {action}
      </div>

      {data ? (
        data.length ? (
          <ul className="m-0 flex list-none flex-col gap-4 p-0">
            {data.map((r) => (
              <ResourceItem key={r.id} resource={r} extra={itemAction?.(r)} />
            ))}
          </ul>
        ) : (
          <Empty className="border">
            <EmptyHeader>
              <EmptyTitle>No resources yet</EmptyTitle>
              <EmptyDescription>{emptyText}</EmptyDescription>
            </EmptyHeader>
          </Empty>
        )
      ) : isPending ? (
        <>
          <p role="status" className="sr-only">
            Loading resources...
          </p>
          <div aria-hidden="true" className="flex flex-col gap-4">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-24 rounded-xl" />
            ))}
          </div>
        </>
      ) : (
        <div role="alert">
          <ErrorState message="Failed to load resources" onRetry={() => refetch()} />
        </div>
      )}
    </Card>
  );
}
