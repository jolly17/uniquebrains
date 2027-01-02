import type { IconifyIcon } from "@iconify/react";
import puzzle from "@iconify-icons/fluent-emoji-flat/puzzle-piece";
import hands from "@iconify-icons/fluent-emoji-flat/raising-hands";
import sparkles from "@iconify-icons/fluent-emoji-flat/sparkles";
import sunflower from "@iconify-icons/fluent-emoji-flat/sunflower";
import { useState, type ReactNode } from "react";
import { Link } from "react-router-dom";

import Emoji from "@/components/Emoji";
import { HeroMascot } from "@/components/HeroMascot";
import { PageField } from "@/components/page";
import SEO from "@/components/SEO";
import { TAP, TEXT_LINK } from "@/lib/styles";
import { cn } from "cn";

const DONATE = "https://milaap.org/fundraisers/support-autistic-kids-1";
const VOLUNTEER = "mailto:hello@uniquebrains.org?subject=I would like to volunteer";

const LINK = cn(TEXT_LINK, TAP);
const LIST = "mt-0 mb-4 list-disc space-y-3 pl-5 leading-relaxed";

// heading on the left, words on the right
function Row({
  title,
  aside,
  children,
}: {
  title: string;
  aside?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="grid gap-4 border-t border-border py-10 first:border-0 md:grid-cols-[15rem_1fr] md:gap-10 md:py-14">
      <div>
        <h2 className="m-0 text-2xl leading-tight font-bold tracking-tight">{title}</h2>
        {aside}
      </div>
      <div className="min-w-0 text-lg leading-relaxed [&_p]:mt-0 [&_p]:mb-4 [&>:last-child]:mb-0">
        {children}
      </div>
    </section>
  );
}

// a pop-it bubble, press it in and out
function Bubble({ icon, color }: { icon: IconifyIcon; color: string }) {
  const [popped, setPopped] = useState(false);
  return (
    <button
      type="button"
      aria-pressed={popped}
      aria-label="Pop the bubble"
      onClick={() => setPopped(!popped)}
      className={cn(
        "grid size-16 shrink-0 cursor-pointer sm:size-20 place-items-center rounded-full border-2 border-edge/15 transition-[box-shadow,transform] duration-150 motion-reduce:transition-none focus-mode:hidden",
        color,
        popped
          ? "translate-y-1 shadow-[inset_0_6px_10px_rgb(0_0_0/0.22)]"
          : "shadow-[inset_0_6px_0_rgb(255_255_255/0.55),inset_0_-6px_8px_rgb(0_0_0/0.08),0_4px_0_rgb(18_51_43/0.18)] dark:shadow-[inset_0_3px_0_rgb(255_255_255/0.15),0_4px_0_rgb(0_0_0/0.45)]",
      )}
    >
      <Emoji icon={icon} size={40} />
    </button>
  );
}

// who runs UniqueBrains, how it is funded, and what "verified" means
export default function About() {
  return (
    <div className="break-words">
      <SEO
        title="Our story | UniqueBrains"
        description="Our story for UniqueBrains. Last updated January 1, 2027."
      />
      <PageField
        sectionId="content"
        title="Our story"
        description="Last updated January 1, 2027"
        breadcrumbs={[{ label: "Home", path: "/" }, { label: "Our story" }]}
        emojis={[
          { icon: sunflower, className: "-top-8 right-8 max-md:hidden", size: 220 },
          { icon: sparkles, className: "right-72 bottom-4 max-md:hidden", size: 90 },
        ]}
      />

      <div className="mx-auto w-full max-w-4xl px-6 py-4 md:py-8">
        <Row
          title="Why we started"
          aside={<HeroMascot className="mt-8 hidden w-fit md:block [&_img]:w-40" />}
        >
          <p>
            UniqueBrains was started by Anjali Goyal, the parent of an autistic son. For years she
            searched for ways to help him thrive, through parenting courses, therapies and research,
            and saw how much of that help sits behind high fees.
          </p>
          <p>
            UniqueBrains is her answer: one free place where anyone can teach and share what they
            know, anyone can learn at their own pace, parents can support each other, and families
            can find care. Learning and support should never be behind a paywall, especially for
            neurodivergent children who already face so many barriers.
          </p>
          <HeroMascot className="mt-4 flex w-fit md:hidden" />
        </Row>

        <Row title="Who is behind it">
          <div className="mb-8 grid gap-8 sm:grid-cols-2 sm:gap-10">
            <figure className="m-0 flex items-start gap-4 sm:flex-col">
              <img
                src="/team/anjali-goyal.jpg"
                alt="Anjali Goyal"
                width={160}
                height={213}
                loading="lazy"
                className="aspect-[3/4] h-auto w-28 shrink-0 rounded-2xl sm:w-40 object-cover"
              />
              <figcaption className="max-w-56 text-base">
                <strong>Anjali Goyal</strong>, founder. Anjali is an IIT Delhi graduate who lives in
                the UK. She uses her technical background to build and run UniqueBrains herself, as
                a volunteer project, with help from other volunteers.
              </figcaption>
            </figure>
            <figure className="m-0 flex items-start gap-4 sm:flex-col">
              <img
                src="/team/abhinav-gupta.jpg"
                alt="Abhinav Gupta"
                width={160}
                height={213}
                loading="lazy"
                className="aspect-[3/4] h-auto w-28 shrink-0 rounded-2xl sm:w-40 object-cover"
              />
              <figcaption className="max-w-56 text-base">
                <strong>Abhinav Gupta</strong>, builder. An IIT Tirupati graduate who lives in India
                and helps design and build UniqueBrains, as a volunteer.
              </figcaption>
            </figure>
          </div>
          <p>
            We would love more help, whether you teach, design, write, code, moderate or spread the
            word.{" "}
            <a href={VOLUNTEER} className={LINK}>
              Volunteer with us
            </a>
            .
          </p>
        </Row>

        <Row title="What we stand for">
          <ul className="m-0 flex list-none flex-col gap-8 p-0">
            {[
              {
                icon: puzzle,
                color: "bg-community",
                title: "Built for neurodiversity:",
                text: "clear pages, calm and focus reading modes, and no pressure.",
              },
              {
                icon: hands,
                color: "bg-join",
                title: "Community-driven:",
                text: "built with and for the neurodivergent community.",
              },
              {
                icon: sparkles,
                color: "bg-courses",
                title: "Celebrating differences:",
                text: 'we don\'t try to "fix" anyone.',
              },
            ].map((v) => (
              <li key={v.title} className="flex items-center gap-5">
                <Bubble icon={v.icon} color={v.color} />
                <span>
                  <strong>{v.title}</strong> {v.text}
                </span>
              </li>
            ))}
          </ul>
        </Row>

        <Row title='What "verified" means'>
          <p>You may see two badges. Both are checked by a UniqueBrains admin.</p>
          <ul className={LIST}>
            <li>
              <strong>Verified professional:</strong> we checked that the person holds a licence or
              registration in the profession shown, and that they work at the practice on their
              listing. It is rechecked every year, and nobody can give it to themselves.
            </li>
            <li>
              <strong>Verified listing:</strong> we checked the credentials of the professional who
              manages the listing, and that their work email matches the practice&apos;s own website
              domain.
            </li>
          </ul>
          <p>
            <Link to="/verification" className={LINK}>
              How verification works
            </Link>
          </p>
          <p className="m-0 text-sm text-muted-foreground">
            A badge is not a recommendation. Answers from professionals are general information, not
            medical advice. Always talk to your own clinician about your situation.
          </p>
        </Row>

        <Row title="How we keep it safe">
          <ul className={LIST}>
            <li>
              In the community you can use a community name and avatar, or post anonymously, instead
              of your real name.
            </li>
            <li>Anyone can report a post, and admins review every report.</li>
            <li>
              We do not sell personal information, and we never use it for advertising. See our{" "}
              <Link to="/privacy-policy" className={LINK}>
                Privacy policy
              </Link>
              .
            </li>
          </ul>
        </Row>

        <Row title="How it is funded">
          <p>
            UniqueBrains runs entirely on donations and volunteers, so it is completely free for
            everyone who uses it. No subscriptions, no hidden fees.
          </p>
          <p>
            It is free for families, but not free to run: servers, security, development and
            reaching more families all cost money.{" "}
            <a href={DONATE} target="_blank" rel="noreferrer" className={LINK}>
              Support UniqueBrains with a donation
            </a>
            .
          </p>
        </Row>

        <Row title="Get in touch">
          <p>
            Questions, ideas or concerns:{" "}
            <a href="mailto:hello@uniquebrains.org" className={LINK}>
              hello@uniquebrains.org
            </a>
            .
          </p>
        </Row>
      </div>
    </div>
  );
}
