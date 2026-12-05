import { NOTE, SHEET } from "@/lib/styles";

// option lists shared by the create and edit course forms

export const CATEGORIES: [string, string][] = [
  ["performing-arts", "Performing Arts"],
  ["visual-arts", "Visual Arts"],
  ["parenting", "Parenting"],
  ["academics", "Academics"],
  ["language", "Language"],
  ["spirituality", "Spirituality"],
  ["lifeskills", "Life Skills"],
  ["hobbies", "Hobbies & Fun"],
  ["networking", "Networking"],
];

export const AGE_GROUPS: [string, string][] = [
  ["All ages", "All ages"],
  ["5-8 years", "5-8 years"],
  ["9-12 years", "9-12 years"],
  ["13-18 years", "13-18 years"],
  ["Adults", "Adults"],
];

export const TIMEZONES: [string, string][] = [
  ["America/New_York", "Eastern Time (ET)"],
  ["America/Chicago", "Central Time (CT)"],
  ["America/Denver", "Mountain Time (MT)"],
  ["America/Los_Angeles", "Pacific Time (PT)"],
  ["America/Anchorage", "Alaska Time (AKT)"],
  ["Pacific/Honolulu", "Hawaii Time (HT)"],
  ["Europe/London", "London (GMT/BST)"],
  ["Europe/Paris", "Paris (CET/CEST)"],
  ["Europe/Berlin", "Berlin (CET/CEST)"],
  ["Asia/Dubai", "Dubai (GST)"],
  ["Asia/Kolkata", "India (IST)"],
  ["Asia/Singapore", "Singapore (SGT)"],
  ["Asia/Tokyo", "Tokyo (JST)"],
  ["Australia/Sydney", "Sydney (AEDT/AEST)"],
];

export const WEEKDAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

export const toggle = (days: string[], day: string) =>
  days.includes(day) ? days.filter((d) => d !== day) : [...days, day];

// form panel and message looks shared by the course forms
export const PANEL = `${SHEET} gap-6 py-6 shadow-none`;
export const ERROR_NOTE = "rounded-[0.875rem] bg-(--color-danger-light) px-5 py-4 text-(--ink)";
export const INFO_NOTE = NOTE;
