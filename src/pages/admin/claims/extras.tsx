import { Link } from "react-router-dom";

import { useAdminCardEdits, useAdminDisputes, useResolveDispute } from "@/apis/admin";
import { Button } from "@/components/ui/button";

const when = (v: string) =>
  new Date(v).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

const show = (v: unknown) => (v == null || v === "" ? "empty" : JSON.stringify(v));

type Listing = { id: string; name: string; milestone: string } | null | undefined;

const ListingLink = ({ listing }: { listing: Listing }) =>
  listing ? (
    <Link to={`/care/${listing.milestone}/${listing.id}`} className="font-semibold underline">
      {listing.name}
    </Link>
  ) : (
    <span>A removed listing</span>
  );

// open disputes and what claimants changed lately, under the claims table
export function Disputes() {
  const { data } = useAdminDisputes();
  const resolve = useResolveDispute();
  const open = (data ?? []).filter((d) => d.status === "open");
  if (!open.length) return null;

  return (
    <section className="mt-10">
      <h2 className="mb-3 text-xl font-bold">Disputed claims</h2>
      <ul className="flex flex-col gap-3">
        {open.map((d) => (
          <li key={d.id} className="rounded-2xl border-2 border-edge p-4">
            <p>
              <ListingLink listing={d.care_resources} /> - {d.profiles?.first_name}{" "}
              {d.profiles?.last_name} ({d.profiles?.email}), {when(d.created_at)}
            </p>
            <p className="my-2">{d.message}</p>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={resolve.isPending}
              onClick={() => resolve.mutate(d.id)}
            >
              Mark resolved
            </Button>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function EditLog() {
  const { data } = useAdminCardEdits();
  if (!data?.length) return null;

  return (
    <section className="mt-10">
      <h2 className="mb-3 text-xl font-bold">Claimant edits</h2>
      <ul className="flex flex-col gap-3">
        {data.map((e) => (
          <li key={e.id} className="rounded-2xl border-2 border-edge p-4">
            <p>
              <ListingLink listing={e.care_resources} /> - {e.profiles?.first_name}{" "}
              {e.profiles?.last_name}, {when(e.created_at)}
            </p>
            <ul className="mt-2 text-sm text-muted-foreground">
              {Object.entries(e.changes).map(([field, { from, to }]) => (
                <li key={field}>
                  {field}: {show(from)} to {show(to)}
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </section>
  );
}
