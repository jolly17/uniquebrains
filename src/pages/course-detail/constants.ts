export const TABS = [
  ["about", "About"],
  ["sessions", "Sessions"],
  ["homework", "Homework"],
  ["resources", "Resources"],
  ["chat", "Chat"],
] as const;

// tabs that open the student course view once enrolled
export const GATED = [
  ["sessions", "Sessions", "Enrol to get the join link for each session."],
  ["homework", "Homework", "Enrol to see assignments and hand them in."],
  ["resources", "Resources", "Enrol to open the files and links shared for this course."],
  ["chat", "Chat", "Enrol to talk with the instructor and the other students in this course."],
] as const;

export const PERKS = ["Live classes", "Online feedback", "Instructor support"];
