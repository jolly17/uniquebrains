import type { ReactNode } from "react";

import { FormField } from "@/components/common/FormField";
import { Button } from "@/components/ui/button";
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
import { CHIP_PILL } from "@/lib/styles";
import { cn } from "@/lib/utils";

// every course form field reports changes in this shape, so one handler serves them all
export type Change = (e: { target: { name: string; value: string } }) => void;

type Options = [string, string][];

// responsive field grid, one column on phones
export const FIELD_GRID = "grid grid-cols-1 gap-x-5 gap-y-6 sm:grid-cols-2";

export function FormError({ children }: { children: ReactNode }) {
  return (
    <div
      role="alert"
      className="mb-6 rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-destructive"
    >
      {children}
    </div>
  );
}

export function SelectField({
  name,
  label,
  value,
  options,
  onChange,
  placeholder,
  hint,
  required,
  className,
}: {
  name: string;
  label: string;
  value: string | number;
  options: Options;
  onChange: Change;
  placeholder?: string;
  hint?: ReactNode;
  required?: boolean;
  className?: string;
}) {
  return (
    <FormField label={label} id={name} hint={hint} className={className}>
      <Select
        name={name}
        value={String(value)}
        onValueChange={(v) => onChange({ target: { name, value: v } })}
        required={required}
      >
        <SelectTrigger id={name} className="w-full data-[size=default]:h-10">
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent>
          {options.map(([v, text]) => (
            <SelectItem key={v} value={v}>
              {text}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </FormField>
  );
}

export function RadioField({
  name,
  label,
  value,
  options,
  onChange,
  hint,
}: {
  name: string;
  label: string;
  value: string;
  options: Options;
  onChange: Change;
  hint?: ReactNode;
}) {
  return (
    <FormField label={label} id={name} hint={hint}>
      <RadioGroup value={value} onValueChange={(v) => onChange({ target: { name, value: v } })}>
        {options.map(([v, text]) => (
          <div key={v} className="flex items-center gap-3">
            <RadioGroupItem value={v} id={`${name}-${v}`} />
            <Label htmlFor={`${name}-${v}`} className="font-normal">
              {text}
            </Label>
          </div>
        ))}
      </RadioGroup>
    </FormField>
  );
}

export function DayPicker({
  selected,
  onChange,
  short,
}: {
  selected: string[];
  onChange: (days: string[]) => void;
  // single letters, the edit page's look
  short?: boolean;
}) {
  return (
    <ToggleGroup
      type="multiple"
      spacing={2}
      value={selected}
      onValueChange={onChange}
      className="flex-wrap"
    >
      {WEEKDAYS.map((day) => (
        <ToggleGroupItem
          key={day}
          value={day}
          aria-label={day}
          className={cn(CHIP_PILL, "min-w-11 px-4")}
        >
          {short ? day[0] : day.slice(0, 3)}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}

type Basics = {
  title: string;
  description: string;
  category: string;
  ageGroup: string;
  enrollmentLimit: string | number;
};

// the fields the create and edit forms have in common
export function CourseBasicsFields({ form, change }: { form: Basics; change: Change }) {
  return (
    <>
      <FormField label="Course title *" id="title">
        <Input
          id="title"
          name="title"
          value={form.title}
          onChange={change}
          required
          placeholder="e.g., Introduction to positive parenting"
          className="h-10"
        />
      </FormField>
      <FormField label="Description *" id="description">
        <Textarea
          id="description"
          name="description"
          value={form.description}
          onChange={change}
          required
          rows={4}
          placeholder="Describe what students will learn..."
          className="min-h-28 resize-y"
        />
      </FormField>
      <div className={FIELD_GRID}>
        <SelectField
          name="category"
          label="Category *"
          value={form.category}
          options={CATEGORIES}
          onChange={change}
          required
        />
        <SelectField
          name="ageGroup"
          label="Age group *"
          value={form.ageGroup}
          options={AGE_GROUPS}
          onChange={change}
          required
        />
        <FormField
          label="Max students"
          id="enrollmentLimit"
          hint="Set to 1 for a one-to-one class."
        >
          <Input
            id="enrollmentLimit"
            name="enrollmentLimit"
            type="number"
            value={form.enrollmentLimit}
            onChange={change}
            min="1"
            placeholder="Unlimited"
            className="h-10"
          />
        </FormField>
        <FormField label="Price ($)" id="price" hint="Free for all">
          <Input id="price" type="number" value="0.00" disabled className="h-10" />
        </FormField>
      </div>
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
