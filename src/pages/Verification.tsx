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
          organisation on their listing.
        </p>
      </section>

      <section>
        <h2>What we check</h2>
        <ul>
          <li>
            Their licence or registration number, against a public registry page or a document they
            send us.
          </li>
          <li>A work email address or a website that matches the organisation.</li>
          <li>That the organisation matches the care listing they are claiming.</li>
        </ul>
        <p>Only UniqueBrains admins do these checks. Nobody can give themselves the badge.</p>
      </section>

      <section>
        <h2>How often we recheck</h2>
        <p>
          Every verification lasts one year. Before it ends, an admin rechecks the licence. If it is
          not renewed, we give a month of grace, then the badge and the listing are removed and the
          person is told. Admins can also remove a badge at any time.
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
