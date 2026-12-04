import { useState } from "react";

import { AUTH_INPUT, AUTH_TEXT_INPUT } from "@/components/AuthShell";
import InfoBanner from "@/components/InfoBanner";
import Modal, { MODAL_BODY, ModalFooter, ModalHeader } from "@/components/Modal";
import { type Homework, type Submission, SUBMISSION_TYPES, longDate } from "@/lib/homework";
import { BTN_PRIMARY, BTN_SECONDARY, FORM_GROUP, FORM_LABEL } from "@/lib/styles";
import { cn } from "@/lib/utils";

type Props = { homework: Homework; onClose: () => void; onSubmit: (s: Submission) => void };

export default function HomeworkSubmissionModal({ homework, onClose, onSubmit }: Props) {
  const [text, setText] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const type = homework.submissionType;

  const submit = () => {
    if (type === "text" && !text.trim())
      return alert("Please enter your response before submitting");
    if (type === "file" && !file) return alert("Please select a file to upload");
    setSubmitting(true);
    // no backend for homework yet, so fake a short wait
    setTimeout(() => {
      onSubmit({
        homeworkId: homework.id,
        submittedAt: new Date().toISOString(),
        content: type === "text" ? text : file?.name || "Completed",
        feedback: null,
        feedbackAt: null,
      });
      setSubmitting(false);
      setDone(true);
      setTimeout(onClose, 1500);
    }, 500);
  };

  if (done) {
    return (
      <Modal onClose={onClose} className="max-w-[400px] px-8 py-12 text-center">
        <div className="mx-auto mb-6 flex size-16 items-center justify-center rounded-full bg-[#10b981] text-[40px] leading-[64px] text-white">
          ✓
        </div>
        <h2 className="mb-2 text-[1.5rem] font-bold text-(--text-primary)">Homework Submitted!</h2>
        <p>Your instructor will review it soon.</p>
      </Modal>
    );
  }

  return (
    <Modal onClose={onClose}>
      <ModalHeader title="Submit Homework" onClose={onClose} />

      <div className={MODAL_BODY}>
        <h3 className="mb-2 text-[1.25rem] font-bold text-(--text-primary)">{homework.title}</h3>
        <p className="mb-8 leading-[1.6] text-(--text-secondary)">{homework.description}</p>

        <div className="mb-6 flex gap-6 rounded-lg bg-[#f9fafb] p-4 text-[0.875rem] leading-[1.6] text-(--text-secondary) max-md:flex-col max-md:gap-2 dark:bg-[#111827]">
          <span>📅 Due: {longDate(homework.dueDate)}</span>
          <span>📎 Type: {SUBMISSION_TYPES[type]}</span>
        </div>

        <div className="mb-6">
          {type === "text" && (
            <div className={FORM_GROUP}>
              <label htmlFor="text-response" className={FORM_LABEL}>
                Your Response *
              </label>
              <textarea
                id="text-response"
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Type your response here..."
                rows={8}
                className={cn(AUTH_INPUT, AUTH_TEXT_INPUT, "min-h-[200px] bg-white")}
              />
            </div>
          )}

          {type === "file" && (
            <div className={FORM_GROUP}>
              <label htmlFor="file-upload" className={FORM_LABEL}>
                Upload File *
              </label>
              <input
                id="file-upload"
                type="file"
                onChange={(e) => e.target.files?.[0] && setFile(e.target.files[0])}
                className="rounded-lg py-2 text-[1rem]"
              />
              {file && (
                <p className="mt-2 rounded-md bg-[#d1fae5] p-2 text-[0.875rem] text-[#065f46]">
                  Selected: {file.name}
                </p>
              )}
            </div>
          )}

          {type === "checkmark" && (
            <div className="rounded-lg border border-[#86efac] bg-[#f0fdf4] p-6 text-center dark:bg-[rgba(16,185,129,0.12)]">
              <p className="text-[1rem]">✓ Click submit to mark this assignment as complete</p>
            </div>
          )}
        </div>

        <InfoBanner icon>Your instructor will be notified when you submit this homework</InfoBanner>
      </div>

      <ModalFooter>
        <button type="button" onClick={onClose} disabled={submitting} className={BTN_SECONDARY}>
          Cancel
        </button>
        <button type="button" onClick={submit} disabled={submitting} className={BTN_PRIMARY}>
          {submitting ? "Submitting..." : "Submit Homework"}
        </button>
      </ModalFooter>
    </Modal>
  );
}
