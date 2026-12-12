export const NEURODIVERSITY = [
  { value: "none", label: "None / neurotypical" },
  { value: "autism", label: "Autism spectrum" },
  { value: "adhd", label: "ADHD" },
  { value: "dyslexia", label: "Dyslexia" },
  { value: "dysgraphia", label: "Dysgraphia" },
  { value: "dyscalculia", label: "Dyscalculia" },
  { value: "other", label: "Other" },
];
export const INTERESTS = [
  { value: "art", label: "Art & drawing" },
  { value: "music", label: "Music" },
  { value: "science", label: "Science" },
  { value: "math", label: "Mathematics" },
  { value: "reading", label: "Reading & literature" },
  { value: "coding", label: "Coding & technology" },
  { value: "sports", label: "Sports & physical activity" },
  { value: "nature", label: "Nature & animals" },
  { value: "history", label: "History" },
  { value: "languages", label: "Languages" },
  { value: "gaming", label: "Gaming" },
  { value: "cooking", label: "Cooking & baking" },
  { value: "other", label: "Other" },
];

export const ROLE_LABEL = "Student's/instructor's";

// the "other" text boxes don't count as changes on their own
export const TRACKED = [
  "firstName",
  "lastName",
  "email",
  "bio",
  "age",
  "expertise",
  "neurodiversityProfile",
  "interests",
] as const;
