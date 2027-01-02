import { Link } from "react-router-dom";
import LegalPage from "@/components/LegalPage";

const DONATE = "https://milaap.org/fundraisers/support-autistic-kids-1";
const VOLUNTEER = "mailto:hello@uniquebrains.org?subject=I would like to volunteer";

// who runs UniqueBrains, how it is funded, and what "verified" means
export default function About() {
  return (
    <LegalPage title="Our story" updated="January 1, 2027">
      <section>
        <h2>Why we started</h2>
        <p>
          UniqueBrains was started by Anjali Goyal, the parent of an autistic son. For
          years she searched for ways to help him thrive, through parenting courses, therapies and
          research, and saw how much of that help sits behind high fees.
        </p>
        <p>
          UniqueBrains is her answer: one free place where anyone can teach and share what they
          know, anyone can learn at their own pace, parents can support each other, and families
          can find care. Learning and support should never be behind a paywall, especially for
          neurodivergent children who already face so many barriers.
        </p>
      </section>

      <section>
        <h2>Who is behind it</h2>
        <div className="not-prose mb-5 flex flex-col items-start gap-4 sm:flex-row sm:items-center">
          <img
            src="/team/anjali-goyal.jpg"
            alt="Anjali Goyal"
            width={120}
            height={160}
            loading="lazy"
            className="h-40 w-30 shrink-0 rounded-2xl border-2 border-edge object-cover"
          />
          <p className="m-0">
            <strong>Anjali Goyal</strong>, founder. Anjali is an IIT Delhi graduate who lives in the
            UK. She uses her technical background to build and run UniqueBrains herself, as a
            volunteer project, with help from other volunteers.
          </p>
        </div>
        <div className="not-prose mb-5 flex flex-col items-start gap-4 sm:flex-row sm:items-center">
          <img
            src="/team/abhinav-gupta.jpg"
            alt="Abhinav Gupta"
            width={120}
            height={160}
            loading="lazy"
            className="h-40 w-30 shrink-0 rounded-2xl border-2 border-edge object-cover"
          />
          <p className="m-0">
            <strong>Abhinav Gupta</strong>, builder. An IIT Tirupati graduate who lives in India and
            helps design and build UniqueBrains, as a volunteer.
          </p>
        </div>
        <p>
          We would love more help, whether you teach, design, write, code, moderate or spread the
          word. <a href={VOLUNTEER}>Volunteer with us</a>.
        </p>
      </section>

      <section>
        <h2>What we stand for</h2>
        <ul>
          <li>
            <strong>Built for neurodiversity:</strong> clear pages, calm and focus reading modes,
            and no pressure.
          </li>
          <li>
            <strong>Community-driven:</strong> built with and for the neurodivergent community.
          </li>
          <li>
            <strong>Celebrating differences:</strong> we don&apos;t try to &quot;fix&quot; anyone.
          </li>
        </ul>
      </section>

      <section>
        <h2>What &quot;verified&quot; means</h2>
        <p>You may see two badges. Both are checked by a UniqueBrains admin.</p>
        <ul>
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
          <Link to="/verification">How verification works</Link>
        </p>
        <p>
          A badge is not a recommendation. Answers from professionals are general information, not
          medical advice. Always talk to your own clinician about your situation.
        </p>
      </section>

      <section>
        <h2>How we keep it safe</h2>
        <ul>
          <li>
            In the community you can use a community name and avatar, or post anonymously, instead
            of your real name.
          </li>
          <li>Anyone can report a post, and admins review every report.</li>
          <li>
            We do not sell personal information, and we never use it for advertising. See our{" "}
            <Link to="/privacy-policy">Privacy policy</Link>.
          </li>
        </ul>
      </section>

      <section>
        <h2>How it is funded</h2>
        <p>
          UniqueBrains runs entirely on donations and volunteers, so it is completely free for
          everyone who uses it. No subscriptions, no hidden fees.
        </p>
        <p>
          It is free for families, but not free to run: servers, security, development and
          reaching more families all cost money.{" "}
          <a href={DONATE} target="_blank" rel="noreferrer">
            Support UniqueBrains with a donation
          </a>
          .
        </p>
      </section>

      <section>
        <h2>Get in touch</h2>
        <p>
          Questions, ideas or concerns: <a href="mailto:hello@uniquebrains.org">hello@uniquebrains.org</a>.
        </p>
      </section>
    </LegalPage>
  );
}
