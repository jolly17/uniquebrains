import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import PageHero from "@/components/PageHero";
import SEO from "@/components/SEO";
import { Skeleton } from "@/components/ui/skeleton";
import { BTN_PRIMARY, ERROR_BOX } from "@/lib/styles";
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

  if (error) {
    return (
      <div className="min-h-screen bg-(--color-off-white)">
        <div className={ERROR_BOX}>{error}</div>
      </div>
    );
  }

  const hero = (
    <PageHero
      title="🌟 Community Hub"
      subtitle="Connect, share, and learn from our vibrant neurodiverse community. Ask questions, share experiences, and find support from people who understand."
    />
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-(--color-off-white)">
        {hero}
        <p role="status" className="sr-only">
          Loading community...
        </p>
        <div
          aria-hidden="true"
          className="mx-auto mb-10 grid max-w-[1400px] grid-cols-[repeat(auto-fill,minmax(320px,1fr))] gap-5 px-5 py-10 max-md:grid-cols-1 max-md:gap-4"
        >
          {Array.from({ length: 6 }, (_, i) => (
            <div
              key={i}
              className="overflow-hidden rounded-xl bg-[color:light-dark(white,#1f2937)] shadow-[0_2px_12px_rgba(0,0,0,0.08)]"
            >
              <Skeleton className="h-40 rounded-none max-md:h-[140px]" />
              <div className="space-y-2 p-4 max-md:p-3">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-3/4" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <>
      <SEO
        title="Community Support for Neurodiverse Families | UniqueBrains"
        description="Connect with parents, share experiences, and get support from people who understand. Ask questions, share tips, and learn from our vibrant neurodiverse community."
        keywords="neurodiversity community, autism support, ADHD parents, special needs community, parenting support, neurodivergent families"
      />
      <div className="min-h-screen bg-(--color-off-white)">
        {hero}

        <div className="mx-auto max-w-[1400px] px-5 py-10">
          <div className="mb-10 grid grid-cols-[repeat(auto-fill,minmax(320px,1fr))] gap-5 max-md:grid-cols-1 max-md:gap-4">
            {topics.map((topic) => (
              <Link
                key={topic.id}
                to={`/community/${topic.slug}`}
                className="group flex h-full flex-col overflow-hidden rounded-xl bg-[color:light-dark(white,#1f2937)] text-inherit shadow-[0_2px_12px_rgba(0,0,0,0.08)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_8px_24px_rgba(0,0,0,0.12)]"
              >
                <div className="relative h-40 shrink-0 overflow-hidden max-md:h-[140px]">
                  <img
                    src={topic.cover_image_url}
                    alt={topic.name}
                    onError={(e) => (e.currentTarget.src = FALLBACK_COVER)}
                    className="size-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-linear-to-t from-black/80 to-transparent p-4">
                    <h2 className="pointer-events-auto m-0 text-[20px] font-bold text-white [text-shadow:0_2px_4px_rgba(0,0,0,0.3)] max-md:text-[18px]">
                      {topic.name}
                    </h2>
                  </div>
                </div>
                <div className="relative z-1 flex flex-1 flex-col bg-[color:light-dark(white,#1f2937)] p-4 max-md:p-3">
                  <p className="mb-4 flex-1 pr-[60px] text-[0.875rem] leading-[1.8] wrap-break-word text-(--text-secondary) max-md:pr-[50px] max-md:text-[12px]">
                    {topic.description}
                  </p>
                  <span className="absolute top-3 right-3 flex items-center gap-1 rounded-full bg-(--color-gray-100) px-3 py-1.5 text-[0.875rem] font-semibold text-(--color-indigo) shadow-[0_1px_2px_0_rgba(0,0,0,0.05)] max-md:top-2 max-md:right-2 max-md:px-2.5 max-md:py-1 max-md:text-[12px]">
                    ❓ {topic.question_count}
                  </span>
                </div>
              </Link>
            ))}
          </div>

          <div className="mt-10 text-center">
            <div className="mx-auto max-w-[600px] rounded-xl bg-[linear-gradient(135deg,light-dark(#f5f7fa,#1f2937)_0%,light-dark(#e8ecf1,#1f2937)_100%)] p-8 shadow-[0_4px_12px_rgba(0,0,0,0.08)] max-md:px-5 max-md:py-6">
              <h3 className="mb-2 text-[1.25rem] text-(--text-primary)">
                Can't find the right topic?
              </h3>
              <p className="mb-5 text-[0.875rem] text-(--text-secondary)">
                Create a new community topic and start the conversation!
              </p>
              <Link to="/community/create-topic" className={BTN_PRIMARY}>
                Create New Topic
              </Link>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
