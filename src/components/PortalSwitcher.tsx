import { useAuth } from "@/context/AuthContext";

// only shows for people who both teach and learn
export default function PortalSwitcher() {
  const { activePortal, availablePortals, switchPortal } = useAuth();
  if (!availablePortals || availablePortals.length < 2) return null;

  const teaching = activePortal === "teach";
  const other = teaching ? "learn" : "teach";

  return (
    <div className="mb-6">
      <div className="flex items-center gap-4 rounded-lg bg-[#f8f9fa] px-4 py-3 max-md:flex-col max-md:items-stretch max-md:gap-2 dark:bg-[#1f2937]">
        <span className="text-[0.875rem] font-medium text-(--text-secondary) max-md:text-center">
          Currently in {teaching ? "Teaching" : "Learning"} Portal
        </span>
        <button
          type="button"
          onClick={() => switchPortal(other)}
          className="group flex cursor-pointer items-center gap-2 rounded-md bg-(--primary-color) px-4 py-2 text-[0.875rem] font-medium text-white no-underline transition-all duration-200 hover:translate-x-0.5 hover:bg-(--primary-hover) focus:outline-2 focus:outline-offset-2 focus:outline-(--primary-color) focus:not-focus-visible:outline-none max-md:justify-center"
        >
          <span className="text-[1.125rem]">{teaching ? "📚" : "👨‍🏫"}</span>
          <span>Switch to {teaching ? "Learning" : "Teaching"} Portal</span>
          <span className="ml-1 transition-transform duration-200 group-hover:translate-x-[3px]">
            →
          </span>
        </button>
      </div>
    </div>
  );
}
