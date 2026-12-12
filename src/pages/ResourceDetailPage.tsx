import { useEffect, useState, type ReactNode } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import { toast } from "sonner";

import BackButton from "@/components/BackButton";
import { PageContainer } from "@/components/page";
import { PageField } from "@/components/page/PageField";
import ReviewModal from "@/components/ReviewModal";
import StarRating from "@/components/StarRating";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/context/AuthContext";
import { CARD, HEADING, PILL } from "@/lib/styles";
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
  radius_m?: number | null;
};

type Review = {
  id: string;
  user_id: string;
  reviewer_name: string;
  rating: number;
  review_text: string;
  created_at: string;
};

type AddressForm = Record<"address" | "city" | "state" | "zip_code" | "country", string>;

const PAGE = "mx-auto min-h-screen max-w-page px-4 py-8 sm:px-6 md:px-12";
const BODY_P = "my-3 leading-relaxed text-muted-foreground";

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
    <section className="mb-10 border-b border-border pb-8 last:mb-0 last:border-0 last:pb-0">
      <h2 className={cn(HEADING, "mb-6")}>{title}</h2>
      {children}
    </section>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="flex flex-col gap-1 text-sm font-medium">
      {label}
      {children}
    </label>
  );
}

export default function ResourceDetailPage() {
  const { milestone = "", resourceId = "" } = useParams();
  const [params] = useSearchParams();
  const { user, profile } = useAuth();
  const isAdmin = profile?.role === "admin";
  const [resource, setResource] = useState<Resource | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [reviews, setReviews] = useState<Review[]>([]);

  const [editing, setEditing] = useState(false);
  const [addressForm, setAddressForm] = useState<AddressForm>({
    address: "",
    city: "",
    state: "",
    zip_code: "",
    country: "",
  });
  const [saving, setSaving] = useState(false);
  const [addressError, setAddressError] = useState<string | null>(null);
  const [addressSaved, setAddressSaved] = useState(false);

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
  }, [resourceId]);

  const reviewed = !!user && reviews.some((r) => r.user_id === user.id);
  const setField = (key: keyof AddressForm, value: string) =>
    setAddressForm((f) => ({ ...f, [key]: value }));

  const saveAddress = async () => {
    setSaving(true);
    setAddressError(null);
    setAddressSaved(false);
    try {
      setResource((await updateResourceAddress(resourceId, addressForm)) as Resource);
      setAddressSaved(true);
      setTimeout(() => {
        setEditing(false);
        setAddressSaved(false);
      }, 2000);
    } catch (err) {
      setAddressError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className={PAGE}>
        <p role="status" className="sr-only">
          Loading resource...
        </p>
        <div aria-hidden="true" className={cn(CARD, "mx-auto max-w-4xl space-y-4 p-6 md:p-10")}>
          <Skeleton className="h-5 w-32" />
          <Skeleton className="h-11 w-2/3" />
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-20 w-full rounded-lg" />
          <Skeleton className="mt-8 h-7 w-56" />
          <Skeleton className="h-36 w-full rounded-xl" />
        </div>
      </div>
    );
  }

  if (error || !resource) {
    return (
      <div className={PAGE}>
        <div className="px-8 py-16 text-center">
          <h2 className={cn(HEADING, "mb-8")}>Resource not found</h2>
          <BackButton to={`/care/${milestone}?${params}`} label={`Back to ${milestone}`} />
        </div>
      </div>
    );
  }

  const coords =
    resource.lat != null && resource.lng != null ? { lat: resource.lat, lng: resource.lng } : null;

  // someone landing here from a shared link has no query, so take the listing's country
  const back = new URLSearchParams(params);
  if (!back.has("country") && resource.country) back.set("country", resource.country);

  return (
    <>
      <PageField
        sectionId="care"
        title={resource.name}
        description={
          <span className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <StarRating rating={resource.rating} size="large" className="gap-1" />
            <span>({resource.review_count ?? 0} reviews)</span>
            {!!resource.experience_years && (
              <span>{resource.experience_years} years of experience</span>
            )}
            {resource.verified && <Badge>✓ Verified</Badge>}
          </span>
        }
        breadcrumbs={[
          { label: "Care journey", path: `/care?country=${back.get("country") ?? ""}` },
          { label: milestone, path: `/care/${milestone}?${back}` },
          { label: resource.name },
        ]}
      />
      <PageContainer narrow className="max-w-4xl">
        <div className={cn(CARD, "p-5 sm:p-8 md:p-10")}>
          {resource.description && (
            <p className="mb-8 text-lg leading-relaxed text-muted-foreground">
              {resource.description}
            </p>
          )}

          <Section title="Contact information">
            <div className="rounded-2xl bg-muted p-4 break-words sm:p-6">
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
                    className="font-medium text-primary underline underline-offset-4"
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
                className="mt-3"
                onClick={() => {
                  setAddressForm({
                    address: resource.address || "",
                    city: resource.city || "",
                    state: resource.state || "",
                    zip_code: resource.zip_code || "",
                    country: resource.country || "IN",
                  });
                  setAddressError(null);
                  setAddressSaved(false);
                  setEditing(true);
                }}
              >
                ✏️ Edit address and re-geocode
              </Button>
            )}

            {isAdmin && editing && (
              <div className={cn(CARD, "mt-4 space-y-4 p-4 shadow-none")}>
                <h3 className="m-0 mb-3 text-[1rem] font-bold">📍 Update Address</h3>
                <div className="flex flex-col gap-2">
                  <Field label="Address *">
                    <Textarea
                      value={addressForm.address}
                      onChange={(e) => setField("address", e.target.value)}
                      rows={3}
                      placeholder="Street address"
                      className="mt-1"
                    />
                  </Field>
                  <div className="grid gap-2 sm:grid-cols-2">
                    <Field label="City">
                      <Input
                        value={addressForm.city}
                        onChange={(e) => setField("city", e.target.value)}
                        placeholder="City"
                        className="mt-1"
                      />
                    </Field>
                    <Field label="State">
                      <Input
                        value={addressForm.state}
                        onChange={(e) => setField("state", e.target.value)}
                        placeholder="State/Province"
                        className="mt-1"
                      />
                    </Field>
                  </div>
                  <div className="grid gap-2 sm:grid-cols-2">
                    <Field label="Postal code">
                      <Input
                        value={addressForm.zip_code}
                        onChange={(e) => setField("zip_code", e.target.value)}
                        placeholder="Postal/ZIP code"
                        className="mt-1"
                      />
                    </Field>
                    <Field label="Country code *">
                      <Input
                        value={addressForm.country}
                        onChange={(e) => setField("country", e.target.value.toUpperCase())}
                        maxLength={2}
                        placeholder="IN, US, GB..."
                        className="mt-1"
                      />
                    </Field>
                  </div>
                </div>

                {addressError && (
                  <p role="alert" className="m-0 mt-2 text-sm text-destructive">
                    ❌ {addressError}
                  </p>
                )}
                {addressSaved && (
                  <p role="status" className="m-0 mt-2 text-sm text-success">
                    ✅ Address updated and re-geocoded successfully!
                  </p>
                )}

                <div className="mt-3 flex flex-wrap gap-2">
                  <Button
                    disabled={saving || !addressForm.address || !addressForm.country}
                    onClick={saveAddress}
                  >
                    {saving ? "⏳ Geocoding..." : "📍 Save and re-geocode"}
                  </Button>
                  <Button
                    variant="outline"
                    disabled={saving}
                    onClick={() => {
                      setEditing(false);
                      setAddressError(null);
                      setAddressSaved(false);
                    }}
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            )}
          </Section>

          {!!resource.tags?.length && (
            <Section title="Services">
              <div className="flex flex-wrap gap-3">
                {resource.tags.map((tag, i) => (
                  <Badge key={i} variant="secondary" className="px-4 py-2 text-base">
                    {tag}
                  </Badge>
                ))}
              </div>
            </Section>
          )}

          {coords && (
            <Section title="Location">
              {!!resource.radius_m && (
                <p className="mb-3 text-base">
                  The exact spot isn't known, so this map shows the general area.
                </p>
              )}
              <div className="relative">
                <iframe
                  width="100%"
                  height="300"
                  scrolling="no"
                  src={`https://www.openstreetmap.org/export/embed.html?bbox=${coords.lng - 0.01},${coords.lat - 0.01},${coords.lng + 0.01},${coords.lat + 0.01}&layer=mapnik${resource.radius_m ? "" : `&marker=${coords.lat},${coords.lng}`}`}
                  title="Resource location map"
                  className="border-0"
                />
              </div>
              <Button asChild variant="link" className="mt-3 h-auto p-0">
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${
                    resource.radius_m
                      ? encodeURIComponent(resource.address ?? "")
                      : `${coords.lat},${coords.lng}`
                  }`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Open in Google Maps
                </a>
              </Button>
            </Section>
          )}

          <Section title={`Reviews (${reviews.length})`}>
            {reviews.length > 0 ? (
              <div className="flex flex-col gap-6">
                {reviews.map((r) => (
                  <div key={r.id} className={cn(CARD, "p-6 shadow-none")}>
                    <div className="mb-3 flex items-center justify-between">
                      <span className="mb-1 font-semibold">{r.reviewer_name}</span>
                    </div>
                    <p className={BODY_P}>{r.review_text}</p>
                    <span className="text-sm text-muted-foreground">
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
              className={cn(PILL, "mt-6")}
            >
              {reviewed ? "You've already reviewed this resource" : "Write a review"}
            </Button>
          </Section>

          <div className="mt-12 border-t-2 border-border pt-8">
            <h3 className={cn(HEADING, "mb-4 text-2xl")}>Share this resource</h3>
            <div className="flex flex-wrap items-center gap-4">
              {[
                {
                  icon: "🔗",
                  title: "Copy link",
                  label: "Copy link to clipboard",
                  onClick: () => {
                    navigator.clipboard.writeText(window.location.href);
                    toast.success("Link copied");
                  },
                },
                {
                  icon: "✉️",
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
                  icon: "💬",
                  title: "Share on WhatsApp",
                  label: "Share on WhatsApp",
                  onClick: () => {
                    const text = encodeURIComponent(
                      `Check out ${resource.name}: ${window.location.href}`,
                    );
                    window.open(`https://wa.me/?text=${text}`, "_blank", "noopener,noreferrer");
                  },
                },
              ].map((b) => (
                <Button
                  key={b.title}
                  onClick={b.onClick}
                  title={b.title}
                  aria-label={b.label}
                  variant="outline"
                  size="icon"
                >
                  {b.icon}
                </Button>
              ))}
            </div>
          </div>
        </div>
      </PageContainer>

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
    </>
  );
}
