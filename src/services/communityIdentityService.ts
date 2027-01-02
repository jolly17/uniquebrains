import {
  generateCommunityHandle,
  generateFallbackThreeWordHandle,
} from "@/lib/communityHandle";
import { supabase } from "@/lib/supabase";
import type { Profile } from "@/types/profile";

const BUCKET = "public-identity-photos";
const MAX_PHOTO_BYTES = 2 * 1024 * 1024;
const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const PUBLIC_IDENTITY_NOT_ALLOWED_MSG =
  "Public identity is only available to verified professionals and published instructors.";

function isRlsStorageError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const err = error as { message?: string; statusCode?: string | number; status?: number };
  if (typeof err.message === "string" && /row-level security/i.test(err.message)) {
    return true;
  }
  return err.statusCode === "403" || err.statusCode === 403 || err.status === 403;
}

export async function checkHandleAvailable(handle: string): Promise<boolean> {
  const { data, error } = await supabase.rpc("is_community_handle_available", {
    p_handle: handle,
  });
  if (error) throw error;
  return Boolean(data);
}

export async function suggestAvailableHandle(): Promise<string> {
  for (let i = 0; i < 12; i++) {
    const candidate = generateCommunityHandle();
    const available = await checkHandleAvailable(candidate);
    if (available) return candidate;
  }
  return generateFallbackThreeWordHandle();
}

export async function setCommunityHandle(handle: string): Promise<Profile> {
  const { data, error } = await supabase.rpc("set_community_handle", {
    p_handle: handle,
  });
  if (error) throw error;
  return data as Profile;
}

export async function confirmCommunityIdentity(params: {
  handle?: string | null;
  avatarKey?: string | null;
}): Promise<Profile> {
  const { data, error } = await supabase.rpc("confirm_community_identity", {
    p_handle: params.handle ?? null,
    p_avatar_key: params.avatarKey ?? null,
  });
  if (error) throw error;
  return data as Profile;
}

export async function updateAvatarKey(userId: string, avatarKey: string): Promise<void> {
  const { error } = await supabase
    .from("profiles")
    .update({ avatar_key: avatarKey })
    .eq("id", userId);
  if (error) throw error;
}

export async function canUsePublicIdentity(): Promise<boolean> {
  const { data, error } = await supabase.rpc("can_use_public_identity");
  if (error) throw error;
  return Boolean(data);
}

export async function setCommunityIdentityMode(params: {
  mode: "avatar" | "public";
  publicName?: string | null;
  publicPhotoUrl?: string | null;
}): Promise<Profile> {
  const { data, error } = await supabase.rpc("set_community_identity_mode", {
    p_mode: params.mode,
    p_public_name: params.publicName ?? null,
    p_public_photo_url: params.publicPhotoUrl ?? null,
  });
  if (error) throw error;
  return data as Profile;
}

// Re-draws onto a square canvas to crop 1:1 and strip all EXIF/location metadata
async function cropSquareAndStripExif(file: File): Promise<File> {
  if (!ALLOWED_TYPES.has(file.type)) {
    throw new Error("Please upload a JPG, PNG, or WebP image.");
  }
  if (file.size > MAX_PHOTO_BYTES) {
    throw new Error("Photo must be 2 MB or smaller.");
  }

  const bitmap = await createImageBitmap(file);
  try {
    const side = Math.min(bitmap.width, bitmap.height);
    const sx = Math.floor((bitmap.width - side) / 2);
    const sy = Math.floor((bitmap.height - side) / 2);
    const target = Math.min(side, 512);

    const canvas = document.createElement("canvas");
    canvas.width = target;
    canvas.height = target;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Could not process image.");
    ctx.drawImage(bitmap, sx, sy, side, side, 0, 0, target, target);

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error("Could not encode image."))),
        "image/webp",
        0.9,
      );
    });

    const stripped = new File([blob], "avatar.webp", { type: "image/webp" });
    if (stripped.size <= MAX_PHOTO_BYTES) return stripped;

    const { default: imageCompression } = await import("browser-image-compression");
    return await imageCompression(stripped, {
      maxSizeMB: 1.8,
      maxWidthOrHeight: 512,
      useWebWorker: true,
      fileType: "image/webp",
    });
  } finally {
    bitmap.close();
  }
}

export async function uploadPublicIdentityPhoto(userId: string, file: File): Promise<string> {
  const allowed = await canUsePublicIdentity();
  if (!allowed) {
    throw new Error(PUBLIC_IDENTITY_NOT_ALLOWED_MSG);
  }

  const cleanFile = await cropSquareAndStripExif(file);
  const path = `${userId}/avatar.webp`;

  const { error } = await supabase.storage.from(BUCKET).upload(path, cleanFile, {
    upsert: true,
    contentType: "image/webp",
  });
  if (error) {
    if (isRlsStorageError(error)) {
      throw new Error(PUBLIC_IDENTITY_NOT_ALLOWED_MSG);
    }
    throw error;
  }

  const { data } = supabase.storage.from(BUCKET).getPublicUrl(path);
  return `${data.publicUrl}?v=${Date.now()}`;
}

export async function deletePublicIdentityPhoto(userId: string): Promise<void> {
  const { error } = await supabase.storage.from(BUCKET).remove([`${userId}/avatar.webp`]);
  if (error) console.warn("Failed to delete public identity photo:", error);
}
