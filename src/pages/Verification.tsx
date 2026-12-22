import { Link } from "react-router-dom";

import LegalPage from "@/components/LegalPage";

export default function Verification() {
  return (
    <LegalPage title="How verification works" updated="December 26, 2026">
      <section>
        <h2>What the badge means</h2>
        <p>
          A "Verified professional" badge means a UniqueBrains admin checked that the person holds a
          licence or registration in the profession shown, and that they are connected to the
          practice or organisation on their listing.
        </p>
      </section>

      <section>
        <h2>Practice owner vs. verified badge</h2>
        <p>
          Managing a practice listing and holding a verified badge are two separate things:
        </p>
        <ul>
          <li>
            <strong>Practice owner / team:</strong> Claiming or adding a practice lets an owner
            update the listing details and manage team members. Practitioners can also ask to join
            an existing practice team without taking over ownership.
          </li>
          <li>
            <strong>Verified professional badge:</strong> Tied to your individual licence or
            registration. Only people whose credentials have been checked by an admin receive the
            badge on their profile and community answers.
          </li>
        </ul>
      </section>

      <section>
        <h2>What we check</h2>
        <ul>
          <li>
            <strong>Credentials:</strong> Your licence or registration number, country, and
            regulator against a public registry page or a certificate you upload.
          </li>
          <li>
            <strong>Work-email check:</strong> If you use a work email on the practice&apos;s own
            domain, we send a 24-hour confirmation link to verify your connection faster. If you use
            a free email provider (such as Gmail or Outlook), your link goes through a manual admin
            check instead.
          </li>
          <li>
            <strong>Practice match:</strong> That the practice or organisation matches the care
            listing you are claiming, joining, or adding.
          </li>
        </ul>
        <p>Only UniqueBrains admins approve credentials. Nobody can give themselves the badge.</p>
      </section>

      <section>
        <h2>How often we recheck</h2>
        <p>
          Every verification lasts one year. Before it ends, an admin rechecks the licence. If it is
          not renewed, we give a month of grace, then the badge is removed and the person is told.
          Admins can also remove a badge at any time.
        </p>
      </section>

      <section>
        <h2>What it does not mean</h2>
        <ul>
          <li>It is not an endorsement. We do not recommend any professional or service.</li>
          <li>
            Answers from verified professionals do not create a therapist-client relationship.
          </li>
          <li>
            Answers are general information, not medical advice or a diagnosis. Talk to your own
            clinician about your situation.
          </li>
          <li>A badge says what was true when we last checked. A licence can change in between.</li>
        </ul>
      </section>

      <section>
        <h2>Report a problem</h2>
        <p>
          Use the Report button on any answer or question, or write to support@uniquebrains.org. See
          also our <Link to="/terms-of-service">Terms of Service</Link> and{" "}
          <Link to="/privacy-policy">Privacy Policy</Link>.
        </p>
      </section>
    </LegalPage>
  );
}
