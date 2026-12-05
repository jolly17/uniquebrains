import { format, parseISO } from "date-fns";
import { CalendarIcon } from "lucide-react";
import type { Control, FieldValues, Path } from "react-hook-form";

import TimeInput from "@/components/TimeInput";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { WEEKDAYS } from "@/lib/courseForm";
import { BTN_LIP, CHIP } from "@/lib/styles";
import { cn } from "@/lib/utils";

type Base<T extends FieldValues> = {
  control: Control<T>;
  name: Path<T>;
  label: string;
  hint?: string;
};

export function TextField<T extends FieldValues>({
  control,
  name,
  label,
  hint,
  multiline,
  ...rest
}: Base<T> & {
  multiline?: boolean;
  type?: string;
  placeholder?: string;
  min?: number;
  max?: number;
  rows?: number;
  disabled?: boolean;
}) {
  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem>
          <FormLabel>{label}</FormLabel>
          <FormControl>
            {multiline ? (
              <Textarea {...field} value={field.value ?? ""} {...rest} />
            ) : (
              <Input {...field} value={field.value ?? ""} {...rest} />
            )}
          </FormControl>
          {hint && <FormDescription>{hint}</FormDescription>}
          <FormMessage />
        </FormItem>
      )}
    />
  );
}

export function SelectField<T extends FieldValues>({
  control,
  name,
  label,
  hint,
  options,
  placeholder,
}: Base<T> & { options: readonly (readonly [string, string])[]; placeholder?: string }) {
  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem>
          <FormLabel>{label}</FormLabel>
          <Select value={field.value ? String(field.value) : ""} onValueChange={field.onChange}>
            <FormControl>
              <SelectTrigger className="w-full">
                <SelectValue placeholder={placeholder} />
              </SelectTrigger>
            </FormControl>
            <SelectContent>
              {options.map(([value, text]) => (
                <SelectItem key={value} value={value}>
                  {text}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {hint && <FormDescription>{hint}</FormDescription>}
          <FormMessage />
        </FormItem>
      )}
    />
  );
}

export function DateField<T extends FieldValues>({
  control,
  name,
  label,
  hint,
  min,
}: Base<T> & { min?: string }) {
  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => {
        const date = field.value ? parseISO(field.value) : undefined;
        return (
          <FormItem>
            <FormLabel>{label}</FormLabel>
            <Popover>
              <PopoverTrigger asChild>
                <FormControl>
                  <Button
                    type="button"
                    variant="outline"
                    className={cn("w-full justify-start font-normal", BTN_LIP.outline)}
                  >
                    <CalendarIcon />
                    {date ? (
                      format(date, "PPP")
                    ) : (
                      <span className="text-muted-foreground">Pick a date</span>
                    )}
                  </Button>
                </FormControl>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={date}
                  onSelect={(d) => field.onChange(d ? format(d, "yyyy-MM-dd") : "")}
                  disabled={min ? { before: parseISO(min) } : undefined}
                  defaultMonth={date}
                />
              </PopoverContent>
            </Popover>
            {hint && <FormDescription>{hint}</FormDescription>}
            <FormMessage />
          </FormItem>
        );
      }}
    />
  );
}

export function TimeField<T extends FieldValues>({ control, name, label, hint }: Base<T>) {
  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem>
          <FormLabel>{label}</FormLabel>
          <TimeInput value={field.value} onChange={field.onChange} />
          {hint && <FormDescription>{hint}</FormDescription>}
          <FormMessage />
        </FormItem>
      )}
    />
  );
}

export function DaysField<T extends FieldValues>({ control, name, label, hint }: Base<T>) {
  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem>
          <FormLabel>{label}</FormLabel>
          <ToggleGroup
            type="multiple"
            spacing={2}
            value={field.value}
            onValueChange={field.onChange}
            className="flex-wrap gap-2 pb-1"
          >
            {WEEKDAYS.map((day) => (
              <ToggleGroupItem
                key={day}
                value={day}
                aria-label={day}
                className={cn(CHIP, "min-w-14")}
              >
                {day.slice(0, 3)}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
          {hint && <FormDescription>{hint}</FormDescription>}
          <FormMessage />
        </FormItem>
      )}
    />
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
    <div className="flex justify-end gap-3 max-md:flex-col-reverse">
      <Button
        type="button"
        variant="outline"
        onClick={onCancel}
        className={cn(BTN_LIP.outline, BTN_LIP.lg)}
      >
        Cancel
      </Button>
      <Button type="submit" disabled={busy} className={cn(BTN_LIP.default, BTN_LIP.lg)}>
        {busy ? busyLabel : label}
      </Button>
    </div>
  );
}
