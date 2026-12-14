import { supabase } from "@/lib/supabase";

const BUCKET = "course-files";

export async function uploadCourseFile(folder: string, file: File) {
  const path = `${folder}/${Date.now()}-${file.name.replace(/[^\w.-]+/g, "_")}`;
  const { error } = await supabase.storage.from(BUCKET).upload(path, file);
  if (error) throw new Error(`Failed to upload file: ${error.message}`);
  return path;
}

export async function removeCourseFile(path: string) {
  const { error } = await supabase.storage.from(BUCKET).remove([path]);
  if (error) console.error("Failed to remove file:", error);
}

// the bucket is private, so links are short lived
export async function getCourseFileUrl(path: string) {
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(path, 3600);
  if (error) throw new Error(`Failed to open file: ${error.message}`);
  return data.signedUrl;
}

// call straight from the click, popup blockers stop a tab opened after an await
export async function openCourseFile(path: string) {
  const tab = window.open("", "_blank");
  if (tab) tab.opener = null;
  try {
    const url = await getCourseFileUrl(path);
    if (tab) tab.location.href = url;
    else window.location.assign(url);
  } catch (error) {
    tab?.close();
    throw error;
  }
}

// uploads are stored as <timestamp>-<name>
export const fileName = (path: string) => path.split("/").pop()!.replace(/^\d+-/, "");
