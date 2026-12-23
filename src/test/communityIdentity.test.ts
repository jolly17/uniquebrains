import { beforeEach, describe, expect, it, vi } from "vitest";

const rpcMock = vi.fn();
const uploadMock = vi.fn();
const getPublicUrlMock = vi.fn();
const fromMock = vi.fn<
  (bucket: string) => { upload: typeof uploadMock; getPublicUrl: typeof getPublicUrlMock }
>(() => ({
  upload: uploadMock,
  getPublicUrl: getPublicUrlMock,
}));

vi.mock("@/lib/supabase", () => ({
  supabase: {
    rpc: (...args: unknown[]) => rpcMock(...args),
    storage: {
      from: (bucket: string) => fromMock(bucket),
    },
  },
}));

import { uploadPublicIdentityPhoto } from "@/services/communityIdentityService";

function mockCanvasAndBitmap() {
  const close = vi.fn();
  globalThis.createImageBitmap = vi.fn(async () => ({
    width: 200,
    height: 200,
    close,
  })) as unknown as typeof createImageBitmap;

  const drawImage = vi.fn();
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
    drawImage,
  } as unknown as CanvasRenderingContext2D);
  vi.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation((cb) => {
    cb(new Blob(["webp-bytes"], { type: "image/webp" }));
  });
}

describe("uploadPublicIdentityPhoto", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    rpcMock.mockReset();
    uploadMock.mockReset();
    getPublicUrlMock.mockReset();
    fromMock.mockClear();
  });

  it("shows a clear message when the user is not allowed a public identity", async () => {
    rpcMock.mockResolvedValue({ data: false, error: null });
    const file = new File(["img"], "photo.png", { type: "image/png" });

    await expect(uploadPublicIdentityPhoto("user-1", file)).rejects.toThrow(
      "Public identity is only available to verified professionals and published instructors.",
    );
    expect(uploadMock).not.toHaveBeenCalled();
  });

  it("translates storage RLS errors into a clear message", async () => {
    mockCanvasAndBitmap();
    rpcMock.mockResolvedValue({ data: true, error: null });
    uploadMock.mockResolvedValue({
      error: { message: "new row violates row-level security policy", statusCode: "403" },
    });
    const file = new File(["img"], "photo.png", { type: "image/png" });

    await expect(uploadPublicIdentityPhoto("user-1", file)).rejects.toThrow(
      "Public identity is only available to verified professionals and published instructors.",
    );
  });

  it("uploads a cropped webp avatar and returns the cache-busted public URL", async () => {
    mockCanvasAndBitmap();
    rpcMock.mockResolvedValue({ data: true, error: null });
    uploadMock.mockResolvedValue({ error: null });
    getPublicUrlMock.mockReturnValue({
      data: {
        publicUrl:
          "https://wxfxvuvlpjxnyxhpquyw.supabase.co/storage/v1/object/public/public-identity-photos/user-1/avatar.webp",
      },
    });
    const file = new File(["img"], "photo.jpg", { type: "image/jpeg" });

    const url = await uploadPublicIdentityPhoto("user-1", file);

    expect(fromMock).toHaveBeenCalledWith("public-identity-photos");
    expect(uploadMock).toHaveBeenCalledWith(
      "user-1/avatar.webp",
      expect.any(File),
      { upsert: true, contentType: "image/webp" },
    );
    expect(url).toMatch(
      /^https:\/\/wxfxvuvlpjxnyxhpquyw\.supabase\.co\/storage\/v1\/object\/public\/public-identity-photos\/user-1\/avatar\.webp\?v=\d+$/,
    );
  });
});
