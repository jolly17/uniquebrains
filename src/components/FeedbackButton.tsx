const FORM_URL = "https://forms.gle/jm5Ud8fjJgoFuC4r5";

export default function FeedbackButton() {
  return (
    <a
      href={FORM_URL}
      data-slot="feedback"
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Share your feedback"
      title="We'd love to hear from you!"
      className="group fixed right-8 bottom-8 z-[999] flex animate-gentle-pulse items-center gap-2 rounded-[50px] bg-linear-135 from-[#667eea] to-[#764ba2] px-6 py-3.5 text-[1rem] font-semibold text-white no-underline shadow-[0_4px_12px_rgba(102,126,234,0.4)] transition-all duration-300 hover:-translate-y-[3px] hover:scale-105 hover:animate-none hover:shadow-[0_6px_20px_rgba(102,126,234,0.5)] active:-translate-y-px active:scale-[1.02] max-md:right-6 max-md:bottom-6 max-md:size-14 max-md:justify-center max-md:rounded-full max-md:p-0 max-xs:right-4 max-xs:bottom-4 max-xs:size-[50px]"
    >
      <span className="animate-wave text-[1.25rem] leading-none group-hover:animate-nudge max-md:text-[1.1rem] max-xs:text-[1rem]">
        💬
      </span>
      <span className="tracking-[0.3px] max-md:hidden">Feedback</span>
    </a>
  );
}
