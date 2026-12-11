import { useSearchParams } from "react-router-dom";

import type { Topic } from "@/components/article";

// the picked topic lives in the url so a link opens on it
export function useTopicParam<T extends string>(key: string, topics: Topic<T>[], fallback: T) {
  const [params, setParams] = useSearchParams();
  const raw = params.get(key);
  const value = topics.find((t) => t.value === raw)?.value ?? fallback;
  const set = (next: T) =>
    setParams(
      (p) => {
        p.set(key, next);
        return p;
      },
      { replace: true },
    );
  return [value, set] as const;
}
