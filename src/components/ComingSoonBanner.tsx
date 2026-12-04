import { useDonationLink } from "@/hooks/useDonationLink";

export default function ComingSoonBanner({
  featureName = "this feature",
}: {
  featureName?: string;
}) {
  const donationLink = useDonationLink();

  return (
    <div className="my-8 flex items-center gap-6 rounded-xl bg-linear-135 from-[#667eea] to-[#764ba2] p-8 text-white shadow-[0_4px_6px_rgba(0,0,0,0.1)] max-md:flex-col max-md:p-6 max-md:text-center">
      {/* the old coming soon page's bigger bouncing icon won over the banner's own */}
      <div className="mb-6 shrink-0 animate-bob text-[5rem] max-md:text-[3.5rem]">🚧</div>
      <div className="max-w-[800px] flex-1 text-center">
        <h3 className="mt-0 mb-2 text-[1.5rem] font-semibold max-md:text-[1.25rem]">
          Coming Soon!
        </h3>
        <p className="mt-0 mb-4 text-[1rem] leading-[1.6] opacity-95 max-md:text-[0.9rem]">
          We're actively developing {featureName}. Your support helps us build these features faster
          and keep UniqueBrains free for everyone.
        </p>
        <a
          href={donationLink}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-block rounded-lg bg-white px-6 py-3 font-semibold text-[#667eea] no-underline shadow-[0_2px_4px_rgba(0,0,0,0.1)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#f8f9fa] hover:shadow-[0_4px_8px_rgba(0,0,0,0.2)] max-md:px-5 max-md:py-[0.65rem] max-md:text-[0.9rem]"
        >
          💚 Support Development
        </a>
      </div>
    </div>
  );
}
