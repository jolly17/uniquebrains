export type Homework = {
  id: string;
  title: string;
  description?: string;
  dueDate: string;
  submissionType: "text" | "file" | "checkmark";
};

export type Submission = {
  homeworkId: string;
  submittedAt: string;
  content: string;
  feedback: string | null;
  feedbackAt: string | null;
};

export const SUBMISSION_TYPES = {
  text: "Text Response",
  file: "File Upload",
  checkmark: "Checkmark Only",
};

export const longDate = (d: string, time = false) =>
  new Date(d).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    ...(time && { hour: "numeric", minute: "2-digit" }),
  });
