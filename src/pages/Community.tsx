import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import PageHero from "@/components/PageHero";
import SEO from "@/components/SEO";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { BTN_LIP, ERROR_BOX, PRESS } from "@/lib/styles";
import { getAllTopics } from "@/services/communityService";

type Topic = {
  id: string;
  slug: string;
  name: string;
  description: string;
  cover_image_url: string;
  question_count: number;
};

const FALLBACK_COVER =
  "https://images.unsplash.com/photo-1557683316-973673baf926?w=800&h=400&fit=crop";

export default function Community() {
  const [topics, setTopics] = useState<Topic[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    getAllTopics()
      .then(setTopics)
      .catch((err) => {
        console.error("Error fetching topics:", err);
        setError("Failed to load community topics");
      })
      .finally(() => setLoading(false));
  }, []);

  if (error) return <div className={ERROR_BOX}>{error}</div>;

  return (
    <>
      <SEO
        title="Community Support for Neurodiverse Families | UniqueBrains"
        description="Connect with parents, share experiences, and get support from people who understand. Ask questions, share tips, and learn from our vibrant neurodiverse community."
        keywords="neurodiversity community, autism support, ADHD parents, special needs community, parenting support, neurodivergent families"
      />
      <div className="max-w-[56rem]">
        <PageHero
          title="Community Hub"
          subtitle="Connect, share, and learn from our vibrant neurodiverse community. Ask questions, share experiences, and find support from people who understand."
        />

        <div className="mb-12 flex flex-col gap-3">
          {loading && (
            <p role="status" className="sr-only">
              Loading community...
            </p>
          )}
          {loading &&
            [0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-24 rounded-[0.875rem]" />)}
          {topics.map((topic) => (
            <Link
              key={topic.id}
              to={`/community/${topic.slug}`}
              className={cn(PRESS, "flex items-center gap-4 p-4 max-md:flex-wrap")}
            >
              <img
                src={topic.cover_image_url}
                alt=""
                onError={(e) => (e.currentTarget.src = FALLBACK_COVER)}
                className="size-20 shrink-0 rounded-lg object-cover max-md:size-16"
              />
              <div className="min-w-0 flex-1">
                <h2 className="m-0 text-xl text-(--ink)">{topic.name}</h2>
                <p className="mt-1 mb-0 max-w-[70ch] leading-relaxed wrap-break-word text-(--muted-ink)">
                  {topic.description}
                </p>
              </div>
              <span className="shrink-0 rounded-full bg-(--sec-tint) px-3 py-1.5 text-[0.9375rem] font-bold text-(--ink)">
                {topic.question_count} {topic.question_count === 1 ? "question" : "questions"}
              </span>
            </Link>
          ))}
        </div>

        <div className="max-w-[40rem]">
          <h2 className="mb-2 text-xl text-(--ink)">Can't find the right topic?</h2>
          <p className="mb-5 text-(--muted-ink)">
            Create a new community topic and start the conversation!
          </p>
          <Button asChild size="lg" className={cn(BTN_LIP.default, BTN_LIP.lg)}>
            <Link to="/community/create-topic">Create New Topic</Link>
          </Button>
        </div>
      </div>
    </>
  );
}
