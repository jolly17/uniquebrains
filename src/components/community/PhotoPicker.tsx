import { useCallback, useRef, useState, type ChangeEvent } from "react";

import { Button } from "@/components/ui/button";
import { IMAGE_TYPES, imageSchema } from "@/schema/community";

export function PhotoPicker({
  value,
  onChange,
}: {
  value: File | null;
  onChange: (file: File | null) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState("");

  const preview = useCallback(
    (img: HTMLImageElement | null) => {
      if (!img || !value) return;
      const url = URL.createObjectURL(value);
      img.src = url;
      return () => URL.revokeObjectURL(url);
    },
    [value],
  );

  const pick = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    // so the same file can be picked again
    e.target.value = "";
    if (!file) return;
    const check = imageSchema.safeParse(file);
    setError(check.success ? "" : check.error.issues[0].message);
    if (check.success) onChange(file);
  };

  return (
    <div className="flex flex-col items-start gap-2">
      <input ref={input} type="file" accept={IMAGE_TYPES.join()} onChange={pick} hidden />
      <Button type="button" variant="outline" onClick={() => input.current?.click()}>
        {value ? "Change photo" : "Add a photo (optional)"}
      </Button>
      <p className="text-sm text-muted-foreground">
        JPG, PNG, GIF or WebP, up to 5MB. Please don't post photos that identify a child.
      </p>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      {value && (
        <div className="flex flex-wrap items-end gap-3">
          <img
            ref={preview}
            alt="Preview of your photo"
            className="max-h-48 max-w-full rounded-2xl border-2 border-edge"
          />
          <Button type="button" variant="text" className="text-base" onClick={() => onChange(null)}>
            Remove photo
          </Button>
        </div>
      )}
    </div>
  );
}
