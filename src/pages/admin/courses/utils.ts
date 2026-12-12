export const options = (values: (string | undefined)[]) =>
  [...new Set(values.filter(Boolean) as string[])].sort().map((v) => ({ value: v, label: v }));

export const published = (on: boolean) => (on ? "good" : "neutral");
