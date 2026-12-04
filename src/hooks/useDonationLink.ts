import { useEffect, useState } from "react";

const GOFUNDME =
  "https://www.gofundme.com/f/help-me-support-autism-awareness-and-families-with-genai";
const MILAAP = "https://milaap.org/fundraisers/support-autistic-kids-1";

const indianTimezone = () =>
  ["Asia/Kolkata", "Asia/Calcutta"].includes(Intl.DateTimeFormat().resolvedOptions().timeZone);

// milaap for india, gofundme for everyone else
export function useDonationLink() {
  const [link, setLink] = useState(() => (indianTimezone() ? MILAAP : GOFUNDME));

  useEffect(() => {
    if (indianTimezone()) return;
    fetch("https://ipapi.co/json/")
      .then((r) => r.json())
      .then((d) => d.country_code === "IN" && setLink(MILAAP))
      .catch(() => {});
  }, []);

  return link;
}
