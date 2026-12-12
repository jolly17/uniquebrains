import { type ComponentProps } from "react";
import { type Control } from "react-hook-form";

import { CheckboxGrid } from "@/components/common/CheckboxGrid";
import { FormField } from "@/components/ui/form";
import { type ProfileValues } from "@/schema/profile";

export function CheckboxField({
  control,
  field: key,
  ...props
}: Omit<ComponentProps<typeof CheckboxGrid>, "selected" | "onToggle"> & {
  control: Control<ProfileValues>;
  field: "expertise" | "neurodiversityProfile" | "interests";
}) {
  return (
    <FormField
      control={control}
      name={key}
      render={({ field }) => (
        <CheckboxGrid
          {...props}
          selected={field.value}
          onToggle={(value) =>
            field.onChange(
              field.value.includes(value)
                ? field.value.filter((v) => v !== value)
                : [...field.value, value],
            )
          }
        />
      )}
    />
  );
}
