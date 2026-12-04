type Props = {
  message?: string;
  onRetry?: () => void;
};

export default function ErrorState({ message = "Something went wrong", onRetry }: Props) {
  return (
    <div className="flex min-h-[300px] items-center justify-center px-4 py-12">
      <div className="max-w-[400px] rounded-lg bg-white p-8 text-center shadow-[0_2px_8px_rgba(0,0,0,0.1)] dark:bg-card">
        <div className="mb-4 text-[3rem]">😕</div>
        <h3 className="mb-6 text-[1.1rem] text-[#333] dark:text-foreground">{message}</h3>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="cursor-pointer rounded-lg bg-[#4f46e5] px-6 py-3 text-[1rem] font-semibold text-white transition-[background] duration-200 hover:-translate-y-0.5 hover:bg-[#4338ca] hover:shadow-[0_4px_12px_rgba(102,126,234,0.4)]"
          >
            Try Again
          </button>
        )}
      </div>
    </div>
  );
}
