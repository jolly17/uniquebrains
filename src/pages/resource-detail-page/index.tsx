import { useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";

import { useCareResource, useCareReviews, useHasReviewed } from "@/apis/care";
import { useCareMembers } from "@/apis/professional";
import BackButton from "@/components/BackButton";
import { PageContainer } from "@/components/page";
import { PageField } from "@/components/page/PageField";
import ReviewModal from "@/components/ReviewModal";
import SaveButton from "@/components/SaveButton";
import SEO from "@/components/SEO";
import StarRating from "@/components/StarRating";
import { VerificationLink } from "@/components/VerifiedBadge";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/context/AuthContext";
import { Card } from "@/components/ui/card";
import { HEADING } from "@/lib/styles";
import { cn } from "cn";

import { AddressEditor } from "./components/address-editor";
import { ClaimSection } from "./components/claim-section";
import { ContactInfo } from "./components/contact-info";
import { LocationSection } from "./components/location-section";
import { OurTeam } from "./components/our-team";
import { ResourceSkeleton } from "./components/resource-skeleton";
import { ReviewsSection } from "./components/reviews-section";
import { Section } from "./components/section";
import { ShareResource } from "./components/share-resource";
import { PAGE } from "./constants";
import { type Resource, type Review } from "./types";

function resourceJsonLd(resource: Resource, milestone: string) {
  const hasAddress = !!(
    resource.address ||
    resource.city ||
    resource.state ||
    resource.zip_code ||
    resource.country
  );
  return {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    name: resource.name,
    ...(resource.description && { description: resource.description }),
    url: `https://uniquebrains.org/care/${milestone}/${resource.id}`,
    ...(resource.phone && { telephone: resource.phone }),
    ...(hasAddress && {
      address: {
        "@type": "PostalAddress",
        ...(resource.address && { streetAddress: resource.address }),
        ...(resource.city && { addressLocality: resource.city }),
        ...(resource.state && { addressRegion: resource.state }),
        ...(resource.zip_code && { postalCode: resource.zip_code }),
        ...(resource.country && { addressCountry: resource.country }),
      },
    }),
    ...((resource.review_count ?? 0) > 0 &&
      resource.rating && {
        aggregateRating: {
          "@type": "AggregateRating",
          ratingValue: resource.rating,
          reviewCount: resource.review_count,
        },
      }),
  };
}

export default function ResourceDetailPage() {
  const { milestone = "", resourceId = "" } = useParams();
  const [params] = useSearchParams();
  const { user, profile } = useAuth();
  const isAdmin = profile?.role === "admin";
  const resourceQuery = useCareResource(resourceId);
  const resource: Resource | undefined = resourceQuery.data;
  const reviews: Review[] = useCareReviews(resourceId).data ?? [];
  const members = useCareMembers(resourceId).data ?? [];
  const [showModal, setShowModal] = useState(false);
  const reviewed = !!useHasReviewed(resourceId, user?.id).data;
  const canReply =
    !!user && (resource?.claimed_by === user.id || members.some((m) => m.user_id === user.id));

  if (resourceQuery.isPending) {
    return <ResourceSkeleton />;
  }

  if (!resource) {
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
      <SEO
        title={`${resource.name}${resource.city ? ` in ${resource.city}` : ""} | UniqueBrains`}
        description={
          resource.description?.slice(0, 160) ||
          `Reviews and contact details for ${resource.name}, a care resource for neurodivergent individuals and families.`
        }
        jsonLd={resourceJsonLd(resource, milestone)}
      />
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
            {resource.claimed_by && (
              <Badge asChild variant="secondary" className="text-sm">
                <Link to={`/professional/${resource.claimed_by}`}>Claimed by the provider</Link>
              </Badge>
            )}
            {resource.claimed_by && <VerificationLink />}
          </span>
        }
        breadcrumbs={[
          { label: "Care journey", path: `/care?country=${back.get("country") ?? ""}` },
          { label: milestone, path: `/care/${milestone}?${back}` },
          { label: resource.name },
        ]}
      >
        <SaveButton resourceId={resource.id} />
      </PageField>
      <PageContainer>
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_24rem]">
          <Card variant="panel" className="min-w-0 p-5 sm:p-8">
            {resource.description && (
              <p className="mb-8 text-lg leading-relaxed text-muted-foreground">
                {resource.description}
              </p>
            )}

            <Section title="Contact information">
              <ContactInfo resource={resource} />

              {isAdmin && <AddressEditor resource={resource} resourceId={resourceId} />}
            </Section>

            {!!resource.tags?.length && (
              <Section title="Services">
                <div className="flex flex-wrap gap-2">
                  {resource.tags.map((tag, i) => (
                    <Badge key={i} variant="secondary" className="px-3 py-1.5 text-sm">
                      {tag}
                    </Badge>
                  ))}
                </div>
              </Section>
            )}

            <ReviewsSection
              resourceId={resourceId}
              reviews={reviews}
              reviewed={reviewed}
              canReply={canReply}
              onWrite={() => setShowModal(true)}
            />

            <ShareResource name={resource.name} />

            <ClaimSection resource={resource} />
          </Card>

          <aside className="flex flex-col gap-6 lg:sticky lg:top-[var(--site-header-clearance)]">
            <OurTeam members={members} />
            {coords && (
              <Card variant="panel" className="p-5 sm:p-6">
                <LocationSection resource={resource} coords={coords} />
              </Card>
            )}
          </aside>
        </div>
      </PageContainer>

      <ReviewModal
        isOpen={showModal}
        resourceId={resourceId}
        resourceName={resource.name}
        onClose={() => setShowModal(false)}
      />
    </>
  );
}
