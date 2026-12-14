const indianTimezone = () =>
  ["Asia/Kolkata", "Asia/Calcutta"].includes(Intl.DateTimeFormat().resolvedOptions().timeZone);

// milaap for india, gofundme for everyone else
export function useDonationLink() {
  return indianTimezone()
    ? import.meta.env.VITE_DONATE_URL_IN
    : import.meta.env.VITE_DONATE_URL_DEFAULT;
}
