import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import { BTN_LIP, NOTE } from "@/lib/styles";

// only shows for people who both teach and learn
export default function PortalSwitcher() {
  const { activePortal, availablePortals, switchPortal } = useAuth();
  if (!availablePortals || availablePortals.length < 2) return null;

  const teaching = activePortal === "teach";
  const other = teaching ? "learn" : "teach";

  return (
    <div
      className={`${NOTE} mb-6 flex items-center justify-between gap-4 max-md:flex-col max-md:items-stretch`}
    >
      <span className="text-base font-semibold text-(--muted-ink)">
        Currently in {teaching ? "teaching" : "learning"} portal
      </span>
      <Button
        type="button"
        className={`${BTN_LIP.default} ${BTN_LIP.sm}`}
        onClick={() => switchPortal(other)}
      >
        Switch to {teaching ? "learning" : "teaching"} portal
      </Button>
    </div>
  );
}
