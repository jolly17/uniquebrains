import { X } from "lucide-react";

import { MultiCombobox } from "@/components/common/MultiCombobox";
import { Button } from "@/components/ui/button";
import { countValues, filterLabel } from "@/lib/careFilter";
import type { Resource } from "@/components/ResourceCard";
import { FILTERS } from "../constants";

export function ResourceFilters({
  resources,
  picked,
  setPicked,
  filtering,
  onClear,
}: {
  resources: Resource[];
  picked: Record<(typeof FILTERS)[number]["param"], string[]>;
  setPicked: (param: string, values: string[]) => void;
  filtering: boolean;
  onClear: () => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      {FILTERS.map(({ param, label, column }) => {
        const options = countValues(resources, column).map(([value, count]) => ({
          value,
          count,
          label: filterLabel(value),
        }));
        return options.length ? (
          <MultiCombobox
            key={param}
            label={label}
            options={options}
            value={picked[param]}
            onValueChange={(v) => setPicked(param, v)}
          />
        ) : null;
      })}
      {FILTERS.flatMap(({ param }) =>
        picked[param].map((v) => (
          <Button
            key={v}
            type="button"
            variant="secondary"
            aria-label={`Remove filter ${v}`}
            onClick={() =>
              setPicked(
                param,
                picked[param].filter((x) => x !== v),
              )
            }
            className="h-auto rounded-full py-1.5 text-base whitespace-normal"
          >
            {filterLabel(v)}
            <X aria-hidden="true" />
          </Button>
        )),
      )}
      {filtering && (
        <Button type="button" onClick={onClear} variant="link" className="text-base">
          Clear filters
        </Button>
      )}
    </div>
  );
}
