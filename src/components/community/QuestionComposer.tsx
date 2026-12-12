import { ImagePlus, X } from "lucide-react";
import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";

import { useCreateQuestion } from "@/apis/community";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/context/AuthContext";
import { CARD, PILL, TEXT_LINK } from "@/lib/styles";
import { cn } from "@/lib/utils";

// collapsed it is one input, expanded it posts a question with optional image
export function QuestionComposer({ topic }: { topic: { id: string; slug: string } }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const create = useCreateQuestion();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [anonymous, setAnonymous] = useState(false);
  const [image, setImage] = useState<File | null>(null);

  const expand = () => {
    if (user) return setOpen(true);
    const url = `/community/${topic.slug}/ask`;
    sessionStorage.setItem("redirectAfterLogin", url);
    navigate("/login", { state: { from: url } });
  };

  const pick = (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) return void toast.error("Please select an image file");
    if (file.size > 5 * 1024 * 1024) return void toast.error("Image size must be less than 5MB");
    setImage(file);
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!user || !title.trim()) return;
    create.mutate(
      {
        topic_id: topic.id,
        author_id: user.id,
        title: title.trim(),
        is_anonymous: anonymous,
        imageFile: image,
      },
      {
        onSuccess: (q) => navigate(`/community/${topic.slug}/question/${q.id}`),
        onError: () => toast.error("Failed to create question. Please try again."),
      },
    );
  };

  if (!open) {
    return (
      <Input
        readOnly
        aria-label="Ask other parents something"
        placeholder="Ask other parents something..."
        onClick={expand}
        onFocus={expand}
        className={cn(CARD, "h-14 cursor-text px-5 text-base md:text-base")}
      />
    );
  }

  return (
    <form onSubmit={submit} className={cn(CARD, "space-y-4 p-5")}>
      <Textarea
        autoFocus
        required
        rows={4}
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        maxLength={300}
        aria-label="Your question"
        placeholder="e.g., How do you deal with meltdowns in public places?"
        className="text-base md:text-base"
      />
      {image && (
        <div className="flex items-center gap-3 text-base">
          <img
            src={URL.createObjectURL(image)}
            alt=""
            className="size-16 rounded-xl object-cover"
          />
          <span className="min-w-0 flex-1 truncate">{image.name}</span>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Remove image"
            onClick={() => setImage(null)}
          >
            <X />
          </Button>
        </div>
      )}
      <Label className="gap-3 text-base font-normal">
        <Checkbox checked={anonymous} onCheckedChange={(v) => setAnonymous(v === true)} />
        Post anonymously (your name will not be shown publicly)
      </Label>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Label className={cn(TEXT_LINK, "cursor-pointer gap-2 text-base")}>
          <ImagePlus className="size-5" />
          Add image (optional)
          <input type="file" accept="image/*" hidden onChange={(e) => pick(e.target.files?.[0])} />
        </Label>
        <div className="flex items-center gap-5">
          <Button
            type="button"
            variant="link"
            className={cn(TEXT_LINK, "p-0 text-base")}
            onClick={() => setOpen(false)}
          >
            Cancel
          </Button>
          <Button type="submit" disabled={create.isPending || !title.trim()} className={PILL}>
            {create.isPending ? "Posting..." : "Post question"}
          </Button>
        </div>
      </div>
    </form>
  );
}
