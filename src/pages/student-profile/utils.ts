export const swapOther = (list: string[], other: string) =>
  list.includes("other") && other.trim()
    ? [...list.filter((v) => v !== "other"), other.trim()]
    : list;
