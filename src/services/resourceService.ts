import { supabase } from "@/lib/supabase";
import { removeCourseFile, uploadCourseFile } from "@/services/courseFileService";

export type Resource = {
  id: string;
  title: string;
  description: string | null;
  resource_type: string;
  file_url: string | null;
  link_url: string | null;
  file_size: number | null;
  created_at: string;
};

export type NewResource = { title: string; description?: string } & (
  { file: File; link?: never } | { link: string; file?: never }
);

export async function getResources(courseId: string): Promise<Resource[]> {
  const { data, error } = await supabase
    .from("resources")
    .select("*")
    .eq("course_id", courseId)
    .order("created_at", { ascending: false });
  if (error) throw new Error(`Failed to load resources: ${error.message}`);
  return data;
}

export async function createResource(courseId: string, input: NewResource) {
  const path = input.file ? await uploadCourseFile(`${courseId}/resources`, input.file) : null;
  const { error } = await supabase.from("resources").insert({
    course_id: courseId,
    title: input.title.trim(),
    description: input.description?.trim() || null,
    resource_type: path ? "file" : "link",
    file_url: path,
    link_url: input.link ?? null,
    file_size: input.file?.size ?? null,
    file_type: input.file?.type ?? null,
  });
  if (error) {
    if (path) await removeCourseFile(path);
    throw new Error(`Failed to add resource: ${error.message}`);
  }
}

export async function deleteResource(resource: Resource) {
  const { error } = await supabase.from("resources").delete().eq("id", resource.id);
  if (error) throw new Error(`Failed to delete resource: ${error.message}`);
  if (resource.file_url) await removeCourseFile(resource.file_url);
}
