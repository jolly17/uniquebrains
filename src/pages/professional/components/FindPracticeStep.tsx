import { useState } from "react";
import { Building2, MapPin, Plus, Search, Users } from "lucide-react";

import { useFindSimilarResources } from "@/apis/professional";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { MILESTONES } from "@/data/milestones";
import type { SimilarResource } from "@/services/professionalService";

export function FindPracticeStep({
  onSelectExisting,
  onAddNew,
}: {
  onSelectExisting: (resource: SimilarResource, mode: "claim" | "join") => void;
  onAddNew: (initialName: string, initialCity: string, initialMilestone?: string) => void;
}) {
  const [name, setName] = useState("");
  const [city, setCity] = useState("");
  const [milestone, setMilestone] = useState<string>("all");

  const searchEnabled = name.trim().length >= 2;
  const { data: matches = [], isFetching } = useFindSimilarResources(
    {
      name,
      city: city || undefined,
      milestone: milestone === "all" ? undefined : milestone,
    },
    searchEnabled,
  );

  const milestoneTitle = (id: string) => MILESTONES.find((m) => m.id === id)?.title ?? id;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold">Find your practice</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Search to see if your clinic, school, or practice is already listed on UniqueBrains.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-1.5 sm:col-span-2">
          <Label htmlFor="find-practice-name">Practice or organization name</Label>
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              id="find-practice-name"
              placeholder="e.g. Bright Steps Speech Therapy"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="pl-9"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="find-practice-city">City (optional)</Label>
          <Input
            id="find-practice-city"
            placeholder="e.g. Austin"
            value={city}
            onChange={(e) => setCity(e.target.value)}
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="find-practice-stage">Care stage (optional)</Label>
          <Select value={milestone} onValueChange={setMilestone}>
            <SelectTrigger id="find-practice-stage">
              <SelectValue placeholder="All stages" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All stages</SelectItem>
              {MILESTONES.map((m) => (
                <SelectItem key={m.id} value={m.id}>
                  {m.title}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {searchEnabled && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-muted-foreground">
              {isFetching
                ? "Searching listings..."
                : matches.length > 0
                  ? `${matches.length} matching ${matches.length === 1 ? "listing" : "listings"}`
                  : "No matching listings found"}
            </h3>
          </div>

          {matches.length > 0 && (
            <ul className="space-y-2.5">
              {matches.map((item) => {
                const isClaimed = Boolean(item.claimed_by);
                const location = [item.city, item.state].filter(Boolean).join(", ");
                return (
                  <li
                    key={item.id}
                    className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-background p-4 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-foreground">{item.name}</span>
                        <span className="rounded-md bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
                          {milestoneTitle(item.milestone)}
                        </span>
                      </div>
                      {(location || item.address) && (
                        <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
                          <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
                          <span className="truncate">{item.address || location}</span>
                        </p>
                      )}
                    </div>

                    {isClaimed ? (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => onSelectExisting(item, "join")}
                      >
                        <Users className="size-4" aria-hidden="true" />
                        Ask to join the team
                      </Button>
                    ) : (
                      <Button
                        type="button"
                        variant="default"
                        size="sm"
                        onClick={() => onSelectExisting(item, "claim")}
                      >
                        <Building2 className="size-4" aria-hidden="true" />
                        Claim this listing
                      </Button>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}

      <div className="flex flex-col items-start justify-between gap-3 border-t border-border pt-5 sm:flex-row sm:items-center">
        <p className="text-sm text-muted-foreground">
          {searchEnabled
            ? "Don't see your practice above?"
            : "Start typing to search, or add a new listing directly."}
        </p>
        <Button
          type="button"
          size="pill"
          onClick={() => onAddNew(name.trim(), city.trim(), milestone === "all" ? undefined : milestone)}
        >
          <Plus className="size-4" aria-hidden="true" />
          Add my practice
        </Button>
      </div>
    </div>
  );
}
