import { Button } from "@/components/ui/button";
import { BTN_LIP, NOTE } from "@/lib/styles";
import { useDonationLink } from "@/hooks/useDonationLink";

export default function ComingSoonBanner({
  featureName = "this feature",
}: {
  featureName?: string;
}) {
  const donationLink = useDonationLink();

  return (
    <div className={`my-10 max-w-[46rem] p-6 ${NOTE}`}>
      <h3 className="mt-0 mb-2 text-2xl text-(--ink) max-md:text-xl">Coming Soon!</h3>
      <p className="mt-0 mb-5 max-w-[70ch] leading-relaxed text-(--ink)">
        We're actively developing {featureName}. Your support helps us build these features faster
        and keep UniqueBrains free for everyone.
      </p>
      <Button asChild className={`${BTN_LIP.default} ${BTN_LIP.lg}`}>
        <a href={donationLink} target="_blank" rel="noopener noreferrer">
          Support Development
        </a>
      </Button>
    </div>
  );
}
