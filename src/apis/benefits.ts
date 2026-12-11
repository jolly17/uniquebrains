import { useQuery } from "@tanstack/react-query";

import { getPublishedBenefits } from "@/services/benefitsService";

export const useBenefits = () =>
  useQuery({ queryKey: ["benefits", "published"], queryFn: getPublishedBenefits });
