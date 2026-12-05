import { useEffect, useState, type ReactNode } from "react";
import { useParams } from "react-router-dom";

import BackButton from "@/components/BackButton";
import ReviewModal from "@/components/ReviewModal";
import StarRating from "@/components/StarRating";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/context/AuthContext";
import { BTN_PRIMARY, BTN_SECONDARY } from "@/lib/styles";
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

type AddressForm = Record<"address" | "city" | "state" | "zip_code" | "country", string>;

const PAGE =
  "mx-[calc(-50vw+50%)] min-h-screen bg-[#f9fafb] px-[calc(50vw-50%)] py-8 dark:bg-[#111827] max-md:p-4";
const TEXT = "text-[color:light-dark(#1f2937,#f9fafb)]";
const BODY_P = "my-3 text-[1.1rem] leading-[1.8] text-[color:light-dark(#374151,#d1d5db)]";
const ADMIN_BTN = "px-4 py-2 text-[0.9rem]";
const ADMIN_FIELD = "mt-1 w-full rounded-sm border border-[#ccc] p-2 text-[0.9rem]";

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
    <div className="mb-12 border-b border-[color:light-dark(#e5e7eb,#374151)] pb-8">
      <h2 className={cn("m-0 mb-6 text-[1.75rem] font-bold max-md:text-[1.35rem]!", TEXT)}>
        {title}
      </h2>
      {children}
    </div>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="text-[0.85rem] font-semibold">
      {label}
      {children}
    </label>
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
        <div
          aria-hidden="true"
          className="mx-auto max-w-[900px] space-y-4 rounded-2xl bg-white p-12 shadow-[0_4px_6px_rgba(0,0,0,0.1)] max-md:p-6 dark:bg-[#1f2937]"
        >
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
          <h2 className="mb-8 text-[#6b7280]">Resource not found</h2>
          <BackButton to={`/care/${milestone}`} label={`Back to ${milestone}`} />
        </div>
      </div>
    );
  }

  const coords = resource.lat && resource.lng ? { lat: resource.lat, lng: resource.lng } : null;

  return (
    <div className={PAGE}>
      <div className="mx-auto max-w-[900px] rounded-2xl bg-white p-12 shadow-[0_4px_6px_rgba(0,0,0,0.1)] max-md:p-6 dark:bg-[#1f2937]">
        <BackButton to={`/care/${milestone}`} label={`Back to ${milestone}`} />

        <div className="mb-4 flex items-center gap-4 max-md:flex-col max-md:items-start">
          <h1 className={cn("m-0 flex-1 text-[2.5rem] font-bold max-md:text-[1.75rem]!", TEXT)}>
            {resource.name}
          </h1>
          {resource.verified && (
            <span className="rounded-md bg-[#10b981] px-4 py-2 text-[1rem] font-semibold whitespace-nowrap text-white">
              {" "}
              Verified
            </span>
          )}
        </div>

        <div className="mb-4 flex items-center gap-3 text-[1.25rem]">
          <StarRating
            rating={resource.rating}
            size="large"
            className="mb-2 gap-2 [&>span]:leading-none [&>span:hover]:scale-110 [&>span:hover]:text-[#f59e0b]"
          />
          <span className="text-[0.9rem] text-[#6b7280]">({resource.review_count} reviews)</span>
        </div>

        {!!resource.experience_years && (
          <div className="mb-8 text-[1.1rem] text-[#6b7280]">
            {" "}
            {resource.experience_years} years of experience
          </div>
        )}

        {resource.description && (
          <div className="my-6 rounded-lg bg-[color:light-dark(#f9fafb,#111827)] p-4">
            <p className="m-0 text-[color:light-dark(#374151,#d1d5db)]">{resource.description}</p>
          </div>
        )}

        <Section title="Contact Information">
          <div className="rounded-xl bg-[color:light-dark(#f9fafb,#111827)] p-6">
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
                  className="font-medium text-[#7c3aed] no-underline hover:underline"
                >
                  {resource.website}
                </a>
              </p>
            )}
          </div>

          {isAdmin && !editing && (
            <button
              className={cn(BTN_SECONDARY, ADMIN_BTN, "mt-3")}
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
              ✏️ Edit Address & Re-geocode
            </button>
          )}

          {isAdmin && editing && (
            <div className="mt-4 rounded-lg border border-[#ddd] bg-[#f9f9f9] p-4 text-[#1f2937]">
              <h3 className="m-0 mb-3 text-[1rem] font-bold">📍 Update Address</h3>
              <div className="flex flex-col gap-2">
                <Field label="Address *">
                  <textarea
                    value={addressForm.address}
                    onChange={(e) => setField("address", e.target.value)}
                    rows={3}
                    placeholder="Street address"
                    className={ADMIN_FIELD}
                  />
                </Field>
                <div className="grid grid-cols-2 gap-2">
                  <Field label="City">
                    <input
                      value={addressForm.city}
                      onChange={(e) => setField("city", e.target.value)}
                      placeholder="City"
                      className={ADMIN_FIELD}
                    />
                  </Field>
                  <Field label="State">
                    <input
                      value={addressForm.state}
                      onChange={(e) => setField("state", e.target.value)}
                      placeholder="State/Province"
                      className={ADMIN_FIELD}
                    />
                  </Field>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <Field label="Postal Code">
                    <input
                      value={addressForm.zip_code}
                      onChange={(e) => setField("zip_code", e.target.value)}
                      placeholder="Postal/ZIP code"
                      className={ADMIN_FIELD}
                    />
                  </Field>
                  <Field label="Country Code *">
                    <input
                      value={addressForm.country}
                      onChange={(e) => setField("country", e.target.value.toUpperCase())}
                      maxLength={2}
                      placeholder="IN, US, GB..."
                      className={ADMIN_FIELD}
                    />
                  </Field>
                </div>
              </div>

              {addressError && (
                <p className="m-0 mt-2 text-[0.85rem] text-[#dc3545]">❌ {addressError}</p>
              )}
              {addressSaved && (
                <p className="m-0 mt-2 text-[0.85rem] text-[#28a745]">
                  ✅ Address updated and re-geocoded successfully!
                </p>
              )}

              <div className="mt-3 flex gap-2">
                <button
                  className={cn(BTN_PRIMARY, ADMIN_BTN)}
                  disabled={saving || !addressForm.address || !addressForm.country}
                  onClick={saveAddress}
                >
                  {saving ? "⏳ Geocoding..." : "📍 Save & Re-geocode"}
                </button>
                <button
                  className={cn(BTN_SECONDARY, ADMIN_BTN)}
                  disabled={saving}
                  onClick={() => {
                    setEditing(false);
                    setAddressError(null);
                    setAddressSaved(false);
                  }}
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </Section>

        {!!resource.tags?.length && (
          <Section title="Services">
            <div className="flex flex-wrap gap-3">
              {resource.tags.map((tag, i) => (
                <span
                  key={i}
                  className="rounded-xl bg-[#f2efff] px-4 py-2 text-[1rem] font-medium text-[#7c3aed] dark:bg-[#312e81] dark:text-[#a78bfa]"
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
              className="relative cursor-pointer"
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
                <div
                  key={r.id}
                  className="rounded-xl border border-[#e5e7eb] bg-[#f9fafb] p-6 transition-all duration-200 hover:border-[#d1d5db] hover:shadow-[0_4px_12px_rgba(0,0,0,0.08)] dark:border-[#374151] dark:bg-[#111827]"
                >
                  <div className="mb-3 flex items-center justify-between">
                    <span className={cn("mb-1 font-semibold", TEXT)}>{r.reviewer_name}</span>
                  </div>
                  <p className={BODY_P}>{r.review_text}</p>
                  <span className="text-[0.9rem] text-[#9ca3af]">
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
          <button
            onClick={() => setShowModal(true)}
            disabled={reviewed}
            className="mt-6 cursor-pointer rounded-lg border-none bg-[#7c3aed] px-8 py-4 text-[1rem] font-semibold text-white transition-all duration-200 enabled:hover:-translate-y-0.5 enabled:hover:bg-[#6d28d9] disabled:cursor-not-allowed disabled:bg-[#ccc] disabled:opacity-60"
          >
            {reviewed ? "You've already reviewed this resource" : "Write a Review"}
          </button>
        </Section>

        <div className="mt-12 border-t-2 border-[color:light-dark(#e5e7eb,#374151)] pt-8">
          <h3 className={cn("m-0 mb-4 text-[1.17em] font-bold max-md:text-[1.1rem]!", TEXT)}>
            Share this resource
          </h3>
          <div className="flex flex-wrap items-center gap-4 max-md:flex-col">
            {[
              {
                icon: "🔗",
                title: "Copy link",
                label: "Copy link to clipboard",
                onClick: () => {
                  navigator.clipboard.writeText(window.location.href);
                  alert("Link copied to clipboard!");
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
                  window.open(`https://wa.me/?text=${text}`, "_blank");
                },
              },
            ].map((b) => (
              <button
                key={b.title}
                onClick={b.onClick}
                title={b.title}
                aria-label={b.label}
                className="cursor-pointer rounded-lg border-none bg-transparent p-2 text-[2rem] text-black transition-transform duration-200 hover:scale-120 hover:bg-black/5"
              >
                {b.icon}
              </button>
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
