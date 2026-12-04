import { supabase } from "@/lib/supabase";
import { isValidUrl, requireOwnCourse } from "@/services/shared";

type ResourceInput = {
  title: string;
  description?: string;
  resource_type: string;
  file_url?: string | null;
  link_url?: string | null;
  file_size?: number | null;
  file_type?: string | null;
  is_public?: boolean;
};

export async function createResource(courseId: string, r: ResourceInput, instructorId: string) {
  if (!courseId || !instructorId) throw new Error("Course ID and instructor ID are required");

  await requireOwnCourse(courseId, instructorId, "You can only add resources to your own courses");

  if (!r.title) throw new Error("Resource title is required");
  if (!["file", "link"].includes(r.resource_type)) {
    throw new Error('Resource type must be either "file" or "link"');
  }
  if (r.resource_type === "file" && !r.file_url) {
    throw new Error("File URL is required for file resources");
  }
  if (r.resource_type === "link" && !r.link_url) {
    throw new Error("Link URL is required for link resources");
  }
  if (r.link_url && !isValidUrl(r.link_url)) throw new Error("Invalid link URL");

  const { data, error } = await supabase
    .from("resources")
    .insert([
      {
        course_id: courseId,
        title: r.title.trim(),
        description: r.description?.trim() || "",
        resource_type: r.resource_type,
        file_url: r.file_url || null,
        link_url: r.link_url || null,
        file_size: r.file_size || null,
        file_type: r.file_type || null,
        is_public: r.is_public || false,
      },
    ])
    .select()
    .single();
  if (error) throw new Error(`Failed to create resource: ${error.message}`);
  return data;
}
