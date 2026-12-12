import { useState, type ReactNode } from "react";

import { useUpdateAddress } from "@/apis/care";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { CARD } from "@/lib/styles";
import { cn } from "@/lib/utils";

import { type AddressForm, type Resource } from "../types";

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="flex flex-col gap-1 text-sm font-medium">
      {label}
      {children}
    </label>
  );
}
export function AddressEditor({
  resource,
  resourceId,
}: {
  resource: Resource;
  resourceId: string;
}) {
  const update = useUpdateAddress(resourceId);

  const [editing, setEditing] = useState(false);
  const [addressForm, setAddressForm] = useState<AddressForm>({
    address: "",
    city: "",
    state: "",
    zip_code: "",
    country: "",
  });
  const setField = (key: keyof AddressForm, value: string) =>
    setAddressForm((f) => ({ ...f, [key]: value }));

  const saveAddress = () =>
    update.mutate(addressForm, {
      onSuccess: () =>
        setTimeout(() => {
          setEditing(false);
          update.reset();
        }, 2000),
    });

  return (
    <>
      {!editing && (
        <Button
          type="button"
          variant="outline"
          className="mt-3"
          onClick={() => {
            setAddressForm({
              address: resource.address || "",
              city: resource.city || "",
              state: resource.state || "",
              zip_code: resource.zip_code || "",
              country: resource.country || "IN",
            });
            update.reset();
            setEditing(true);
          }}
        >
          ✏️ Edit address and re-geocode
        </Button>
      )}

      {editing && (
        <div className={cn(CARD, "mt-4 space-y-4 p-4 shadow-none")}>
          <h3 className="m-0 mb-3 text-[1rem] font-bold">📍 Update Address</h3>
          <div className="flex flex-col gap-2">
            <Field label="Address *">
              <Textarea
                value={addressForm.address}
                onChange={(e) => setField("address", e.target.value)}
                rows={3}
                placeholder="Street address"
                className="mt-1"
              />
            </Field>
            <div className="grid gap-2 sm:grid-cols-2">
              <Field label="City">
                <Input
                  value={addressForm.city}
                  onChange={(e) => setField("city", e.target.value)}
                  placeholder="City"
                  className="mt-1"
                />
              </Field>
              <Field label="State">
                <Input
                  value={addressForm.state}
                  onChange={(e) => setField("state", e.target.value)}
                  placeholder="State/Province"
                  className="mt-1"
                />
              </Field>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              <Field label="Postal code">
                <Input
                  value={addressForm.zip_code}
                  onChange={(e) => setField("zip_code", e.target.value)}
                  placeholder="Postal/ZIP code"
                  className="mt-1"
                />
              </Field>
              <Field label="Country code *">
                <Input
                  value={addressForm.country}
                  onChange={(e) => setField("country", e.target.value.toUpperCase())}
                  maxLength={2}
                  placeholder="IN, US, GB..."
                  className="mt-1"
                />
              </Field>
            </div>
          </div>

          {update.error && (
            <p role="alert" className="m-0 mt-2 text-sm text-destructive">
              ❌ {update.error.message}
            </p>
          )}
          {update.isSuccess && (
            <p role="status" className="m-0 mt-2 text-sm text-success">
              ✅ Address updated and re-geocoded successfully!
            </p>
          )}

          <div className="mt-3 flex flex-wrap gap-2">
            <Button
              isLoading={update.isPending}
              disabled={!addressForm.address || !addressForm.country}
              onClick={saveAddress}
            >
              {update.isPending ? "⏳ Geocoding..." : "📍 Save and re-geocode"}
            </Button>
            <Button
              variant="outline"
              disabled={update.isPending}
              onClick={() => {
                setEditing(false);
                update.reset();
              }}
            >
              Cancel
            </Button>
          </div>
        </div>
      )}
    </>
  );
}
