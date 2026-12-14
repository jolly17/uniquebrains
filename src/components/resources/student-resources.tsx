import { ResourceList } from "./resource-list";

export function StudentResources({ courseId }: { courseId: string }) {
  return (
    <ResourceList
      courseId={courseId}
      emptyText="Your instructor hasn't shared anything for this course."
    />
  );
}
