import type { Resource } from "@/components/ResourceCard";

// any of the ticked values within a group, all groups together
export function filterResources(
  resources: Resource[],
  search: string,
  tags: string[],
  conditions: string[],
) {
  const q = search.trim().toLowerCase();
  return resources.filter(
    (r) =>
      (!tags.length || tags.some((t) => r.tags?.includes(t))) &&
      (!conditions.length || conditions.some((c) => r.condition?.includes(c))) &&
      (!q ||
        [r.name, r.description, r.address, ...(r.tags ?? [])].some((s) =>
          s?.toLowerCase().includes(q),
        )),
  );
}

// most common first, so the useful ones are at the top of the menu
export function countValues(resources: Resource[], key: "tags" | "condition") {
  const counts = new Map<string, number>();
  for (const v of resources.flatMap((r) => r[key] ?? [])) counts.set(v, (counts.get(v) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}

export const filterLabel = (value: string) => value.replace(" (Earlier term was MR)", "");
