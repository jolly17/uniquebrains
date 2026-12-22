import { Dices } from "lucide-react";
import { useState } from "react";

import { BrainAvatar } from "@/components/BrainAvatar";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DEFAULT_AVATAR_KEY,
  EXTRAS,
  GLASSES,
  MOODS,
  PALETTES,
  PRESETS,
  brainAvatarAlt,
  buildBrainAvatar,
  parseBrainAvatar,
  randomBrainAvatar,
} from "@/lib/brainAvatar";

function formatOptionLabel(label: string) {
  if (label === "no glasses" || label === "nothing extra") return "None";
  return label.charAt(0).toUpperCase() + label.slice(1);
}

export function AvatarPickerDialog({
  open,
  onOpenChange,
  initialKey,
  communityHandle,
  onSave,
  saving = false,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialKey?: string | null;
  communityHandle?: string | null;
  onSave: (avatarKey: string) => void | Promise<void>;
  saving?: boolean;
}) {
  const [pickedKey, setPickedKey] = useState<string | null>(null);

  const draftKey = pickedKey ?? (initialKey || DEFAULT_AVATAR_KEY);

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) setPickedKey(null);
    onOpenChange(nextOpen);
  };

  const parts = parseBrainAvatar(draftKey) ?? parseBrainAvatar(DEFAULT_AVATAR_KEY)!;

  const updatePart = (key: keyof typeof parts, value: number) => {
    setPickedKey(buildBrainAvatar({ ...parts, [key]: value }));
  };

  const handleSave = async () => {
    try {
      await onSave(draftKey);
      handleOpenChange(false);
    } catch {
      // caller handles error feedback
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="text-2xl font-extrabold">Choose your avatar</DialogTitle>
          <DialogDescription>
            Pick one, or customise the colours, glasses and mood. You can change it any time.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-6 sm:grid-cols-[12rem_1fr] sm:items-start">
          <div className="flex flex-col items-center gap-3 rounded-2xl border-2 border-edge bg-muted/40 p-4 text-center">
            <BrainAvatar avatarKey={draftKey} size="xl" />
            {communityHandle && (
              <p className="text-base font-extrabold break-words">{communityHandle}</p>
            )}
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setPickedKey(randomBrainAvatar())}
              className="w-full"
            >
              <Dices className="size-4" />
              Surprise me
            </Button>
          </div>

          <div className="flex flex-col gap-4">
            <div>
              <p className="mb-2 text-xs font-bold tracking-wide text-muted-foreground uppercase">
                Presets
              </p>
              <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
                {PRESETS.map((preset) => {
                  const active = preset === draftKey;
                  return (
                    <button
                      key={preset}
                      type="button"
                      aria-label={brainAvatarAlt(preset)}
                      aria-pressed={active}
                      onClick={() => setPickedKey(preset)}
                      className={`aspect-square cursor-pointer rounded-xl border-2 p-1 transition-colors ${
                        active
                          ? "border-edge bg-join ring-2 ring-edge/30"
                          : "border-border bg-card hover:border-edge/60"
                      }`}
                    >
                      <BrainAvatar avatarKey={preset} bare decorative />
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-col gap-3 rounded-2xl border border-border bg-muted/30 p-3.5">
              <fieldset className="flex flex-col gap-2">
                <legend className="text-xs font-bold tracking-wide text-muted-foreground uppercase">
                  Colours
                </legend>
                <div className="flex flex-wrap gap-2">
                  {PALETTES.map((pal, i) => {
                    const active = parts.color === i;
                    return (
                      <button
                        key={pal.name}
                        type="button"
                        aria-label={`${pal.name} colours`}
                        aria-pressed={active}
                        onClick={() => updatePart("color", i)}
                        className={`relative size-8 cursor-pointer overflow-hidden rounded-full border-2 border-edge transition-transform ${
                          active
                            ? "scale-110 ring-2 ring-edge ring-offset-2 ring-offset-background"
                            : "hover:scale-105"
                        }`}
                      >
                        <span
                          className="absolute inset-y-0 left-0 w-1/2"
                          style={{ backgroundColor: pal.a }}
                        />
                        <span
                          className="absolute inset-y-0 right-0 w-1/2"
                          style={{ backgroundColor: pal.b }}
                        />
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="avatar-glasses" className="text-xs font-bold text-muted-foreground uppercase">
                    Glasses
                  </Label>
                  <Select
                    value={String(parts.glasses)}
                    onValueChange={(v) => updatePart("glasses", Number(v))}
                  >
                    <SelectTrigger id="avatar-glasses" size="sm" className="w-full bg-background">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {GLASSES.map((g, i) => (
                        <SelectItem key={g} value={String(i)}>
                          {formatOptionLabel(g)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="avatar-mood" className="text-xs font-bold text-muted-foreground uppercase">
                    Mood
                  </Label>
                  <Select
                    value={String(parts.mood)}
                    onValueChange={(v) => updatePart("mood", Number(v))}
                  >
                    <SelectTrigger id="avatar-mood" size="sm" className="w-full bg-background">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {MOODS.map((m, i) => (
                        <SelectItem key={m} value={String(i)}>
                          {formatOptionLabel(m)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="avatar-extra" className="text-xs font-bold text-muted-foreground uppercase">
                    Extra
                  </Label>
                  <Select
                    value={String(parts.extra)}
                    onValueChange={(v) => updatePart("extra", Number(v))}
                  >
                    <SelectTrigger id="avatar-extra" size="sm" className="w-full bg-background">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {EXTRAS.map((ex, i) => (
                        <SelectItem key={ex} value={String(i)}>
                          {formatOptionLabel(ex)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-3 border-t border-border pt-4">
          <Button type="button" variant="text" onClick={() => handleOpenChange(false)}>
            Cancel
          </Button>
          <Button type="button" size="pill" onClick={handleSave} isLoading={saving}>
            Save avatar
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
