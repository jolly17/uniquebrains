import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertTriangle, ArrowLeft } from "lucide-react";
import { useForm, useWatch } from "react-hook-form";

import { useFindSimilarResources } from "@/apis/professional";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { MILESTONES } from "@/data/milestones";
import { geocodeAddress } from "@/lib/geocoding";
import { createPracticeSchema, type CreatePracticeValues } from "@/schema/professional";
import type { SimilarResource } from "@/services/professionalService";

export function AddPracticeStep({
  initialValues,
  onBackToSearch,
  onSelectExisting,
  onComplete,
}: {
  initialValues?: Partial<CreatePracticeValues>;
  onBackToSearch: () => void;
  onSelectExisting: (resource: SimilarResource, mode: "claim" | "join") => void;
  onComplete: (values: CreatePracticeValues) => void;
}) {
  const [geocoding, setGeocoding] = useState(false);

  const form = useForm<CreatePracticeValues>({
    resolver: zodResolver(createPracticeSchema),
    defaultValues: {
      kind: initialValues?.kind ?? "practice",
      name: initialValues?.name ?? "",
      milestone: initialValues?.milestone ?? "therapies",
      serviceMode: initialValues?.serviceMode ?? "in_person",
      address: initialValues?.address ?? "",
      city: initialValues?.city ?? "",
      state: initialValues?.state ?? "",
      country: initialValues?.country ?? "",
      lat: initialValues?.lat ?? null,
      lng: initialValues?.lng ?? null,
      phone: initialValues?.phone ?? "",
      email: initialValues?.email ?? "",
      website: initialValues?.website ?? "",
      description: initialValues?.description ?? "",
      services: initialValues?.services ?? "",
    },
  });

  const name = useWatch({ control: form.control, name: "name" }) ?? "";
  const city = useWatch({ control: form.control, name: "city" }) ?? "";
  const milestone = useWatch({ control: form.control, name: "milestone" });
  const serviceMode = useWatch({ control: form.control, name: "serviceMode" });
  const onlineOnly = serviceMode === "online";

  const { data: similar = [] } = useFindSimilarResources(
    { name, city: city || undefined, milestone },
    name.trim().length >= 2,
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const current = form.getValues();

    if (current.serviceMode !== "online" && (current.lat == null || current.lng == null)) {
      const addrOk = await form.trigger(["address"]);
      if (!addrOk) return;
      setGeocoding(true);
      try {
        const coords = await geocodeAddress({
          address: current.address,
          city: current.city,
          state: current.state,
          country: current.country,
        });
        if (!coords) {
          form.setError("address", {
            type: "manual",
            message: "Could not locate this address on the map. Check the street address and city.",
          });
          setGeocoding(false);
          return;
        }
        form.setValue("lat", coords.lat, { shouldValidate: true });
        form.setValue("lng", coords.lng, { shouldValidate: true });
      } catch {
        form.setError("address", {
          type: "manual",
          message: "Could not locate this address right now. Please try again.",
        });
        return;
      } finally {
        setGeocoding(false);
      }
    }

    await form.handleSubmit((values) => {
      onComplete(
        values.serviceMode === "online"
          ? { ...values, address: "", city: "", state: "", country: "", lat: null, lng: null }
          : values,
      );
    })(e);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-xl font-bold">Add your practice</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Tell families who you are, what care stage you support, and how to reach you.
          </p>
        </div>
        <Button type="button" variant="text" size="sm" onClick={onBackToSearch}>
          <ArrowLeft className="size-4" aria-hidden="true" />
          Back to search
        </Button>
      </div>

      <Form {...form}>
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField
              control={form.control}
              name="kind"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Listing type</FormLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select type" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="practice">Practice / clinic</SelectItem>
                      <SelectItem value="solo">Solo practitioner</SelectItem>
                      <SelectItem value="organization">Organization / NGO</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="milestone"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Care stage</FormLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select care stage" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {MILESTONES.map((m) => (
                        <SelectItem key={m.id} value={m.id}>
                          {m.title}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem className="sm:col-span-2">
                  <FormLabel>Practice or display name</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g. Bright Steps Speech Therapy" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          {similar.length > 0 && (
            <Alert className="border-edge bg-muted/40">
              <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <div className="flex-1 space-y-2">
                <p className="text-sm font-bold">Similar listings already exist</p>
                <p className="text-sm text-muted-foreground">
                  Avoid creating a duplicate — if one of these is your practice, claim or join it
                  instead:
                </p>
                <ul className="space-y-1.5">
                  {similar.slice(0, 3).map((item) => (
                    <li
                      key={item.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-card px-3 py-2 text-sm"
                    >
                      <span className="font-medium text-foreground">
                        {item.name}
                        {item.city ? ` · ${item.city}` : ""}
                      </span>
                      <Button
                        type="button"
                        variant="outline"
                        size="xs"
                        onClick={() => onSelectExisting(item, item.claimed_by ? "join" : "claim")}
                      >
                        {item.claimed_by ? "Ask to join" : "Claim"}
                      </Button>
                    </li>
                  ))}
                </ul>
              </div>
            </Alert>
          )}

          <div className="space-y-3 rounded-xl border border-border bg-background p-4">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <FormField
                control={form.control}
                name="serviceMode"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>How do you see families?</FormLabel>
                    <FormControl>
                      <ToggleGroup
                        type="single"
                        variant="outline"
                        value={field.value}
                        onValueChange={(v) => v && field.onChange(v)}
                      >
                        <ToggleGroupItem value="in_person">In-person</ToggleGroupItem>
                        <ToggleGroupItem value="online">Online</ToggleGroupItem>
                        <ToggleGroupItem value="both">Both</ToggleGroupItem>
                      </ToggleGroup>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="flex items-center gap-2 pt-1 sm:pt-5">
                <Checkbox
                  id="online-only-toggle"
                  checked={onlineOnly}
                  onCheckedChange={(checked) => {
                    form.setValue("serviceMode", checked ? "online" : "in_person", {
                      shouldValidate: true,
                    });
                  }}
                />
                <Label htmlFor="online-only-toggle" className="cursor-pointer text-sm font-medium">
                  We only offer online sessions
                </Label>
              </div>
            </div>

            {!onlineOnly && (
              <div className="grid grid-cols-1 gap-4 pt-2 sm:grid-cols-2">
                <FormField
                  control={form.control}
                  name="address"
                  render={({ field }) => (
                    <FormItem className="sm:col-span-2">
                      <FormLabel>Street address</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="e.g. 1200 Oakridge Ave, Suite 200"
                          {...field}
                          onChange={(e) => {
                            field.onChange(e);
                            form.setValue("lat", null);
                            form.setValue("lng", null);
                          }}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="city"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>City</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="Austin"
                          {...field}
                          onChange={(e) => {
                            field.onChange(e);
                            form.setValue("lat", null);
                            form.setValue("lng", null);
                          }}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="grid grid-cols-2 gap-3">
                  <FormField
                    control={form.control}
                    name="state"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>State / region</FormLabel>
                        <FormControl>
                          <Input placeholder="TX" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="country"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Country</FormLabel>
                        <FormControl>
                          <Input placeholder="USA" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField
              control={form.control}
              name="phone"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Phone (optional)</FormLabel>
                  <FormControl>
                    <Input type="tel" placeholder="+1 (555) 234-5678" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="website"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Website (optional)</FormLabel>
                  <FormControl>
                    <Input type="url" placeholder="https://example.org" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Public contact email (optional)</FormLabel>
                  <FormControl>
                    <Input type="email" placeholder="hello@practice.org" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="services"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Services offered (optional)</FormLabel>
                  <FormControl>
                    <Input placeholder="Speech therapy, AAC, Parent coaching" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem className="sm:col-span-2">
                  <FormLabel>About your practice (optional)</FormLabel>
                  <FormControl>
                    <Textarea
                      rows={3}
                      placeholder="Who you work with, ages supported, and what families can expect."
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <div className="flex justify-end border-t border-border pt-5">
            <Button type="submit" size="pill" isLoading={geocoding}>
              {geocoding ? "Locating address..." : "Continue to credentials"}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}
