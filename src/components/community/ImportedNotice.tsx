import { Badge } from "@/components/ui/badge";
import { Alert } from "@/components/ui/alert";

export function NotMedicalAdvice() {
  return <Badge variant="outline">Not medical advice</Badge>;
}

export function ImportedNotice() {
  return (
    <Alert className="text-base">
      <p>
        <strong>Not medical advice.</strong> Some discussions are collated from public forums, with
        names anonymized. Talk to a qualified professional before acting on anything here.
      </p>
    </Alert>
  );
}
