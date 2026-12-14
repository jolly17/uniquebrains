import { beforeEach, describe, expect, it, vi } from "vitest";

import { withImage } from "./communityService";

const storage = vi.hoisted(() => ({
  upload: vi.fn<(path: string, body: Blob) => Promise<{ error: null }>>(async () => ({
    error: null,
  })),
  remove: vi.fn<(paths: string[]) => Promise<{ error: null }>>(async () => ({ error: null })),
  getPublicUrl: (path: string) => ({ data: { publicUrl: `https://x/community-images/${path}` } }),
}));
vi.mock("@/lib/supabase", () => ({ supabase: { storage: { from: () => storage } } }));

// gifs skip the resize, which needs a real canvas
const gif = new File(["GIF89a"], "a.gif", { type: "image/gif" });

describe("withImage", () => {
  beforeEach(() => vi.clearAllMocks());

  it("keeps the upload when the post saves", async () => {
    const url = await withImage(gif, async (image) => image);
    expect(url).toContain(storage.upload.mock.calls[0][0]);
    expect(storage.remove).not.toHaveBeenCalled();
  });

  it("removes the upload when saving fails", async () => {
    await expect(withImage(gif, () => Promise.reject(new Error("nope")))).rejects.toThrow("nope");
    expect(storage.remove).toHaveBeenCalledWith([storage.upload.mock.calls[0][0]]);
  });

  it("saves without a photo", async () => {
    expect(await withImage(null, async (image) => image)).toBeNull();
    expect(storage.upload).not.toHaveBeenCalled();
  });
});
