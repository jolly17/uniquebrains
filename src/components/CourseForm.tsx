import type { ComponentProps, ReactNode } from "react";
import {
  useFormContext,
  useWatch,
  type ControllerRenderProps,
  type FieldValues,
} from "react-hook-form";

import TimeInput from "@/components/TimeInput";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { AGE_GROUPS, CATEGORIES, WEEKDAYS } from "@/lib/courseForm";
import { CURRENCIES } from "@/lib/pricing";
import { cn } from "@/lib/utils";

type Options = [string, string][];
type FieldInfo = { name: string; label?: string; hint?: ReactNode };

// responsive field grid, one column on phones
export const FIELD_GRID = "grid grid-cols-1 gap-x-5 gap-y-6 sm:grid-cols-2";

export function FormError({ children }: { children: ReactNode }) {
  return (
    <Alert variant="destructive" className="mb-6 p-4">
      {children}
    </Alert>
  );
}

// label, control, hint and error for whichever form is around it
function Field({
  name,
  label,
  hint,
  className,
  children,
}: FieldInfo & {
  className?: string;
  children: (field: ControllerRenderProps<FieldValues, string>) => ReactNode;
}) {
  const { control } = useFormContext();
  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem className={className}>
          {label && <FormLabel>{label}</FormLabel>}
          {children(field)}
          {hint && <FormDescription>{hint}</FormDescription>}
          <FormMessage />
        </FormItem>
      )}
    />
  );
}

export function TextField({
  name,
  label,
  hint,
  className,
  ...props
}: FieldInfo & Omit<ComponentProps<typeof Input>, "name">) {
  return (
    <Field name={name} label={label} hint={hint}>
      {(field) => (
        <FormControl>
          <Input {...field} {...props} className={cn("h-10", className)} />
        </FormControl>
      )}
    </Field>
  );
}

export function TextAreaField({
  name,
  label,
  hint,
  ...props
}: FieldInfo & Omit<ComponentProps<typeof Textarea>, "name">) {
  return (
    <Field name={name} label={label} hint={hint}>
      {(field) => (
        <FormControl>
          <Textarea {...field} rows={4} className="min-h-28 resize-y" {...props} />
        </FormControl>
      )}
    </Field>
  );
}

export function SelectField({
  options,
  placeholder,
  required,
  ...info
}: FieldInfo & {
  options: Options;
  placeholder?: string;
  required?: boolean;
  className?: string;
}) {
  return (
    <Field {...info}>
      {(field) => (
        <Select
          name={field.name}
          value={String(field.value)}
          // radix reports "" for a stored value that has no option, keep the value
          onValueChange={(v) => v && field.onChange(v)}
          required={required}
        >
          <FormControl>
            <SelectTrigger
              ref={field.ref}
              onBlur={field.onBlur}
              className="w-full data-[size=default]:h-10"
            >
              <SelectValue placeholder={placeholder} />
            </SelectTrigger>
          </FormControl>
          <SelectContent>
            {options.map(([v, text]) => (
              <SelectItem key={v} value={v}>
                {text}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
    </Field>
  );
}

export function RadioField({ options, ...info }: FieldInfo & { options: Options }) {
  return (
    <Field {...info}>
      {(field) => (
        <FormControl>
          <RadioGroup value={field.value} onValueChange={field.onChange}>
            {options.map(([v, text]) => (
              <div key={v} className="flex items-center gap-3">
                <RadioGroupItem value={v} id={`${info.name}-${v}`} />
                <Label htmlFor={`${info.name}-${v}`} className="font-normal">
                  {text}
                </Label>
              </div>
            ))}
          </RadioGroup>
        </FormControl>
      )}
    </Field>
  );
}

export function TimeField({ required, ...info }: FieldInfo & { required?: boolean }) {
  return (
    <Field {...info}>
      {(field) => (
        <FormControl>
          <TimeInput
            ref={field.ref}
            value={field.value}
            onChange={field.onChange}
            onBlur={field.onBlur}
            required={required}
          />
        </FormControl>
      )}
    </Field>
  );
}

export function DaysField({
  short,
  ...info
}: FieldInfo & {
  // single letters, the edit page's look
  short?: boolean;
}) {
  return (
    <Field {...info}>
      {(field) => (
        <FormControl>
          <ToggleGroup
            type="multiple"
            spacing={2}
            value={field.value}
            onValueChange={field.onChange}
            className="flex-wrap"
          >
            {WEEKDAYS.map((day) => (
              <ToggleGroupItem
                key={day}
                value={day}
                aria-label={day}
                variant="chip"
                className="min-w-11 px-4"
              >
                {short ? day[0] : day.slice(0, 3)}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </FormControl>
      )}
    </Field>
  );
}

export function PriceFields() {
  const price = useWatch({ name: "price" });
  return (
    <>
      <div className={FIELD_GRID}>
        <TextField
          name="price"
          label="Price"
          hint="0 means free. Students pay you directly, not through UniqueBrains."
          type="number"
          min="0"
          step="0.01"
          placeholder="0"
        />
        <SelectField name="currency" label="Currency" options={CURRENCIES} />
      </div>
      {Number(price) > 0 && (
        <TextAreaField
          name="paymentInstructions"
          label="How to pay *"
          hint="Shown only to people who ask for a place."
          placeholder="e.g. UPI ID, bank transfer details or a payment link"
          required
        />
      )}
    </>
  );
}

// the fields the create and edit forms have in common
export function CourseBasicsFields() {
  return (
    <>
      <TextField
        name="title"
        label="Course title *"
        required
        placeholder="e.g., Introduction to positive parenting"
      />
      <TextAreaField
        name="description"
        label="Description *"
        required
        placeholder="Describe what students will learn..."
      />
      <div className={FIELD_GRID}>
        <SelectField name="category" label="Category *" options={CATEGORIES} required />
        <SelectField name="ageGroup" label="Age group *" options={AGE_GROUPS} required />
        <TextField
          name="enrollmentLimit"
          label="Max students"
          hint="Set to 1 for a one-to-one class."
          type="number"
          min="1"
          placeholder="Unlimited"
        />
      </div>
      <PriceFields />
    </>
  );
}

export function FormActions({
  onCancel,
  busy,
  label,
  busyLabel,
}: {
  onCancel: () => void;
  busy: boolean;
  label: string;
  busyLabel: string;
}) {
  return (
    <div className="mt-8 flex flex-col-reverse gap-3 border-t border-border pt-6 sm:flex-row sm:justify-end">
      <Button type="button" onClick={onCancel} variant="outline" className="sm:min-w-32">
        Cancel
      </Button>
      <Button type="submit" isLoading={busy} className="sm:min-w-32">
        {busy ? busyLabel : label}
      </Button>
    </div>
  );
}
