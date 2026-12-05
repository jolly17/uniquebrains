import { Envelope, LinkSimple, SealCheck, WhatsappLogo } from "@phosphor-icons/react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState, type ReactNode } from "react";
import { useForm } from "react-hook-form";
import { useParams } from "react-router-dom";
import { toast } from "sonner";
import { z } from "zod";

import BackButton from "@/components/BackButton";
import ReviewModal from "@/components/ReviewModal";
import StarRating from "@/components/StarRating";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/context/AuthContext";
import { BTN_LIP, SHEET } from "@/lib/styles";
import { supabase } from "@/lib/supabase";
import { cn } from "@/lib/utils";
import { updateResourceAddress } from "@/services/careResourceService";

type Resource = {
  id: string;
  name: string;
  verified?: boolean;
  rating?: number | null;
  review_count?: number;
  experience_years?: number | null;
  description?: string;
  address?: string;
  city?: string;
  state?: string;
  zip_code?: string;
  country?: string;
  phone?: string;
  email?: string;
  website?: string;
  tags?: string[];
  lat?: number;
  lng?: number;
};

type Review = {
  id: string;
  user_id: string;
  reviewer_name: string;
  rating: number;
  review_text: string;
  created_at: string;
};

const addressSchema = z.object({
  address: z.string().trim().min(1, "Address is required"),
  city: z.string(),
  state: z.string(),
  zip_code: z.string(),
  country: z.string().trim().length(2, "Use a 2 letter country code"),
});
type AddressForm = z.infer<typeof addressSchema>;

const TEXT = "text-(--ink)";
const BODY_P = "my-3 max-w-[70ch] text-lg leading-relaxed text-(--ink)";

const fetchReviews = async (resourceId: string) => {
  const { data, error } = await supabase
    .from("care_reviews")
    .select("*")
    .eq("resource_id", resourceId)
    .eq("is_approved", true)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as Review[];
};

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="mb-12 border-b-[1.5px] border-(--line) pb-8">
      <h2 className={cn("m-0 mb-6 text-[1.75rem] max-md:text-[1.35rem]!", TEXT)}>{title}</h2>
      {children}
    </div>
  );
}

export default function ResourceDetailPage() {
  const { milestone = "", resourceId = "" } = useParams();
  const { user, profile } = useAuth();
  const isAdmin = profile?.role === "admin";
  const [resource, setResource] = useState<Resource | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [reviews, setReviews] = useState<Review[]>([]);

  const [editing, setEditing] = useState(false);
  const addressForm = useForm<AddressForm>({
    resolver: zodResolver(addressSchema),
    defaultValues: { address: "", city: "", state: "", zip_code: "", country: "" },
  });
  const saving = addressForm.formState.isSubmitting;

  useEffect(() => {
    if (!resourceId) return;
    let live = true;
    supabase
      .from("care_resources")
      .select("*")
      .eq("id", resourceId)
      .single()
      .then(({ data, error }) => {
        if (!live) return;
        if (error) {
          console.error("Error fetching resource:", error);
          setError(error.message);
        } else setResource(data);
        setLoading(false);
      });
    fetchReviews(resourceId)
      .then((r) => live && setReviews(r))
      .catch((err) => console.error("Error fetching reviews:", err));
    return () => {
      live = false;
    };
  }, [resourceId, user]);

  const reviewed = !!user && reviews.some((r) => r.user_id === user.id);
  const saveAddress = async (values: AddressForm) => {
    try {
      setResource((await updateResourceAddress(resourceId, values)) as Resource);
      toast.success("Address updated and re-geocoded successfully!");
      setEditing(false);
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  if (loading) {
    return (
      <div role="status" aria-live="polite" className="max-w-[56rem]">
        <p className="sr-only">Loading resource...</p>
        <Skeleton className="h-64 rounded-xl" />
      </div>
    );
  }

  if (error || !resource) {
    return (
      <div>
        <h2 className="mb-6 text-(--muted-ink)">Resource not found</h2>
        <BackButton to={`/care/${milestone}`} label={`Back to ${milestone}`} />
      </div>
    );
  }

  const coords = resource.lat && resource.lng ? { lat: resource.lat, lng: resource.lng } : null;

  return (
    <div>
      <div className="max-w-[56rem]">
        <BackButton to={`/care/${milestone}`} label={`Back to ${milestone}`} />

        <div className="mb-4 flex items-center gap-4 max-md:flex-col max-md:items-start">
          <h1 className={cn("m-0 flex-1 text-[2.5rem] max-md:text-[1.75rem]!", TEXT)}>
            {resource.name}
          </h1>
          {resource.verified && (
            <span className="rounded-lg border-[1.5px] border-(--color-success) px-4 py-2 font-bold whitespace-nowrap text-(--ink)">
              <SealCheck
                weight="duotone"
                size={18}
                className="mr-1 inline align-[-3px]"
                aria-hidden
              />
              Verified
            </span>
          )}
        </div>

        <div className="mb-4 flex items-center gap-3 text-[1.25rem]">
          <StarRating
            rating={resource.rating}
            size="large"
            className="mb-2 gap-2 [&>span]:leading-none"
          />
          <span className="text-base text-(--muted-ink)">({resource.review_count} reviews)</span>
        </div>

        {!!resource.experience_years && (
          <div className="mb-8 text-lg text-(--muted-ink)">
            {resource.experience_years} years of experience
          </div>
        )}

        {resource.description && (
          <p className="my-6 max-w-[70ch] text-lg leading-relaxed text-(--ink)">
            {resource.description}
          </p>
        )}

        <Section title="Contact Information">
          <div>
            <p className={cn(BODY_P, "my-4")}>
              <strong>Address:</strong> {resource.address}, {resource.city}, {resource.state}{" "}
              {resource.zip_code}
            </p>
            {resource.phone && (
              <p className={cn(BODY_P, "my-4")}>
                <strong>Phone:</strong> {resource.phone}
              </p>
            )}
            {resource.email && (
              <p className={cn(BODY_P, "my-4")}>
                <strong>Email:</strong> {resource.email}
              </p>
            )}
            {resource.website && (
              <p className={cn(BODY_P, "my-4")}>
                <strong>Website:</strong>{" "}
                <a
                  href={resource.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-(--sec) underline"
                >
                  {resource.website}
                </a>
              </p>
            )}
          </div>

          {isAdmin && !editing && (
            <Button
              type="button"
              variant="outline"
              className={cn(BTN_LIP.outline, "mt-3")}
              onClick={() => {
                addressForm.reset({
                  address: resource.address || "",
                  city: resource.city || "",
                  state: resource.state || "",
                  zip_code: resource.zip_code || "",
                  country: resource.country || "IN",
                });
                setEditing(true);
              }}
            >
              Edit Address & Re-geocode
            </Button>
          )}

          {isAdmin && editing && (
            <Form {...addressForm}>
              <form
                onSubmit={addressForm.handleSubmit(saveAddress)}
                noValidate
                className="mt-6 flex max-w-[36rem] flex-col gap-5 text-(--ink)"
              >
                <h3 className="m-0 text-lg">Update Address</h3>
                <FormField
                  control={addressForm.control}
                  name="address"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Address *</FormLabel>
                      <FormControl>
                        <Textarea rows={3} placeholder="Street address" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="grid grid-cols-2 gap-4 max-md:grid-cols-1">
                  <FormField
                    control={addressForm.control}
                    name="city"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>City</FormLabel>
                        <FormControl>
                          <Input placeholder="City" {...field} />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={addressForm.control}
                    name="state"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>State</FormLabel>
                        <FormControl>
                          <Input placeholder="State/Province" {...field} />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={addressForm.control}
                    name="zip_code"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Postal Code</FormLabel>
                        <FormControl>
                          <Input placeholder="Postal/ZIP code" {...field} />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={addressForm.control}
                    name="country"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Country Code *</FormLabel>
                        <FormControl>
                          <Input
                            maxLength={2}
                            placeholder="IN, US, GB..."
                            {...field}
                            onChange={(e) => field.onChange(e.target.value.toUpperCase())}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <div className="flex gap-3">
                  <Button type="submit" disabled={saving} className={BTN_LIP.default}>
                    {saving ? "Geocoding..." : "Save & Re-geocode"}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    className={BTN_LIP.outline}
                    disabled={saving}
                    onClick={() => setEditing(false)}
                  >
                    Cancel
                  </Button>
                </div>
              </form>
            </Form>
          )}
        </Section>

        {!!resource.tags?.length && (
          <Section title="Services">
            <div className="flex flex-wrap gap-3">
              {resource.tags.map((tag, i) => (
                <span
                  key={i}
                  className="rounded-full border-[1.5px] border-(--sec) bg-(--surface) px-4 py-2 font-bold text-(--ink)"
                >
                  {tag}
                </span>
              ))}
            </div>
          </Section>
        )}

        {coords && (
          <Section title="Location">
            <div
              onClick={() =>
                window.open(
                  `https://www.google.com/maps/search/?api=1&query=${coords.lat},${coords.lng}`,
                  "_blank",
                )
              }
              title="Click to open in Google Maps"
              className={cn(SHEET, "relative cursor-pointer overflow-hidden")}
            >
              <iframe
                width="100%"
                height="300"
                scrolling="no"
                src={`https://www.openstreetmap.org/export/embed.html?bbox=${coords.lng - 0.01},${coords.lat - 0.01},${coords.lng + 0.01},${coords.lat + 0.01}&layer=mapnik&marker=${coords.lat},${coords.lng}`}
                title="Resource location map"
                className="pointer-events-none border-0"
              />
            </div>
          </Section>
        )}

        <Section title={`Reviews (${reviews.length})`}>
          {reviews.length > 0 ? (
            <div className="flex flex-col gap-6">
              {reviews.map((r) => (
                <div key={r.id} className={cn(SHEET, "p-6")}>
                  <div className="mb-3 flex items-center justify-between">
                    <span className={cn("mb-1 font-bold", TEXT)}>{r.reviewer_name}</span>
                  </div>
                  <p className={BODY_P}>{r.review_text}</p>
                  <span className="text-(--muted-ink)">
                    {new Date(r.created_at).toLocaleDateString("en-US", {
                      year: "numeric",
                      month: "long",
                      day: "numeric",
                    })}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className={BODY_P}>No reviews yet. Be the first to review this resource!</p>
          )}
          <Button
            onClick={() => setShowModal(true)}
            disabled={reviewed}
            className={cn(BTN_LIP.default, BTN_LIP.lg, "mt-6")}
          >
            {reviewed ? "You've already reviewed this resource" : "Write a Review"}
          </Button>
        </Section>

        <div className="mt-12 border-t-[1.5px] border-(--line) pt-8">
          <h3 className={cn("m-0 mb-4 text-xl max-md:text-[1.1rem]!", TEXT)}>
            Share this resource
          </h3>
          <div className="flex flex-wrap items-center gap-4 max-md:flex-col">
            {[
              {
                Icon: LinkSimple,
                title: "Copy link",
                label: "Copy link to clipboard",
                onClick: () => {
                  navigator.clipboard.writeText(window.location.href);
                  toast.success("Link copied to clipboard!");
                },
              },
              {
                Icon: Envelope,
                title: "Share via email",
                label: "Share via email",
                onClick: () => {
                  const subject = encodeURIComponent(`Check out ${resource.name}`);
                  const body = encodeURIComponent(
                    `I found this resource that might interest you: ${window.location.href}`,
                  );
                  window.location.href = `mailto:?subject=${subject}&body=${body}`;
                },
              },
              {
                Icon: WhatsappLogo,
                title: "Share on WhatsApp",
                label: "Share on WhatsApp",
                onClick: () => {
                  const text = encodeURIComponent(
                    `Check out ${resource.name}: ${window.location.href}`,
                  );
                  window.open(`https://wa.me/?text=${text}`, "_blank");
                },
              },
            ].map((b) => (
              <Button
                key={b.title}
                type="button"
                variant="outline"
                className={BTN_LIP.outline}
                onClick={b.onClick}
                title={b.title}
                aria-label={b.label}
              >
                <b.Icon weight="duotone" size={18} aria-hidden />
                {b.title}
              </Button>
            ))}
          </div>
        </div>
      </div>

      <ReviewModal
        isOpen={showModal}
        resourceId={resourceId}
        resourceName={resource.name}
        onClose={() => setShowModal(false)}
        onSubmitSuccess={() => {
          setShowModal(false);
          fetchReviews(resourceId)
            .then(setReviews)
            .catch((err) => console.error("Error fetching reviews:", err));
        }}
      />
    </div>
  );
}
