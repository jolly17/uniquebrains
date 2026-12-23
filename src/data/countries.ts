// countries the care map supports, centred on each country's geographic middle (the first one is the default)
export const COUNTRIES: {
  code: string;
  name: string;
  flag: string;
  center: [number, number];
  zoom: number;
}[] = [
  { code: "IN", name: "India", flag: "🇮🇳", center: [20.5937, 78.9629], zoom: 5 },
  { code: "US", name: "United States", flag: "🇺🇸", center: [39.8283, -98.5795], zoom: 4 },
  { code: "GB", name: "United Kingdom", flag: "🇬🇧", center: [54.7024, -3.2766], zoom: 6 },
];
