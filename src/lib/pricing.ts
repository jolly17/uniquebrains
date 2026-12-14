export const CURRENCIES: [string, string][] = [
  ["USD", "US dollar ($)"],
  ["INR", "Indian rupee (₹)"],
  ["GBP", "British pound (£)"],
  ["EUR", "Euro (€)"],
];

export const formatPrice = (price?: number | null, currency?: string | null) =>
  price
    ? new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: currency || "USD",
        minimumFractionDigits: price % 1 ? 2 : 0,
      }).format(price)
    : "Free";

// unconfirmed requests are cancelled after a week
export const requestExpiry = (enrolledAt: string) =>
  new Date(Date.parse(enrolledAt) + 7 * 24 * 60 * 60 * 1000).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
