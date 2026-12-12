import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";

import { useAddBenefitSource } from "@/apis/benefits";
import { ADMIN_CARD } from "@/components/admin/AdminUI";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { BENEFIT_CATEGORIES, categoryLabel, formatChecked } from "@/data/benefits";
import { cn } from "@/lib/utils";
import { benefitSourceSchema, type BenefitSourceValues } from "@/schema/admin";
import type { BenefitSource } from "@/services/benefitsService";

import { CATEGORY_OPTIONS, COUNTRY_OPTIONS } from "../constants";

export function Sources({ sources, onAdded }: { sources: BenefitSource[]; onAdded: () => void }) {
  const form = useForm<BenefitSourceValues>({
    resolver: zodResolver(benefitSourceSchema),
    defaultValues: {
      company: "",
      url: "",
      category: BENEFIT_CATEGORIES[0].value,
      country: "GB",
    },
  });
  const add = useAddBenefitSource();
  const formError = add.error && (add.error.message || "Couldn't add that source");

  const submit = async (values: BenefitSourceValues) => {
    try {
      await add.mutateAsync(values);
      onAdded();
      form.resetField("company");
      form.resetField("url");
    } catch {
      // shown under the form from add.error
    }
  };

  const select = (
    name: "category" | "country",
    label: string,
    options: { value: string; label: string }[],
  ) => (
    <FormField
      control={form.control}
      name={name}
      render={({ field }) => (
        <FormItem>
          <FormLabel>{label}</FormLabel>
          <Select value={field.value} onValueChange={field.onChange}>
            <FormControl>
              <SelectTrigger ref={field.ref} className="w-full">
                <SelectValue />
              </SelectTrigger>
            </FormControl>
            <SelectContent>
              {options.map((o) => (
                <SelectItem key={o.value} value={o.value}>
                  {o.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FormItem>
      )}
    />
  );

  return (
    <div className="flex flex-col gap-6">
      <Form {...form}>
        <form
          onSubmit={form.handleSubmit(submit)}
          className={cn(ADMIN_CARD, "flex flex-col gap-4 p-4 sm:p-6")}
        >
          <h2 className="text-lg font-bold text-foreground">Add source</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField
              control={form.control}
              name="company"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Company</FormLabel>
                  <FormControl>
                    <Input {...field} required />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="url"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Page URL</FormLabel>
                  <FormControl>
                    <Input {...field} type="url" required placeholder="https://" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            {select("category", "Category", CATEGORY_OPTIONS)}
            {select("country", "Country", COUNTRY_OPTIONS)}
          </div>
          {formError && <p className="text-sm text-destructive">{formError}</p>}
          <div>
            <Button type="submit" isLoading={add.isPending} className="max-sm:w-full">
              {add.isPending ? "Adding..." : "Add source"}
            </Button>
          </div>
        </form>
      </Form>

      {sources.length === 0 ? (
        <p className="p-12 text-center text-muted-foreground">No sources yet.</p>
      ) : (
        <ul className="flex list-none flex-col gap-3 p-0">
          {sources.map((s) => {
            const failing = s.fail_count >= 3;
            return (
              <li
                key={s.id}
                className={cn(
                  ADMIN_CARD,
                  "flex flex-col gap-1 p-4",
                  failing && "border-2 border-destructive",
                )}
              >
                <p className="font-bold break-words text-foreground">
                  {s.company}
                  <span className="font-normal text-muted-foreground">
                    {" "}
                    ({categoryLabel(s.category)}, {s.country}
                    {!s.active && ", inactive"})
                  </span>
                </p>
                <a
                  href={s.url}
                  target="_blank"
                  rel="noopener"
                  className="text-sm break-all text-primary underline underline-offset-2"
                >
                  {s.url}
                </a>
                <p className="text-sm text-muted-foreground">
                  Last checked: {formatChecked(s.last_checked_at) ?? "never"}
                  {s.last_changed_at && <>. Last changed {formatChecked(s.last_changed_at)}</>}
                  {". "}
                  <span
                    className={cn(
                      failing && "rounded-sm bg-destructive/10 px-1.5 font-bold text-destructive",
                    )}
                  >
                    {s.fail_count} {s.fail_count === 1 ? "failure" : "failures"}
                  </span>
                </p>
                {s.last_error && (
                  <p className="text-sm break-words text-destructive">Last error: {s.last_error}</p>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
