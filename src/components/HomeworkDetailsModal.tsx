import type { ReactNode } from "react";

import Modal, { MODAL_BODY, ModalFooter, ModalHeader } from "@/components/Modal";
import { type Homework, type Submission, SUBMISSION_TYPES, longDate } from "@/lib/homework";
import { BTN_PRIMARY } from "@/lib/styles";

const BOX = "rounded-lg border border-(--border-color) bg-white dark:bg-[#111827]";

function Section({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <div className="mb-8">
      {title && <h4 className="mb-4 text-[1rem] font-semibold text-(--text-primary)">{title}</h4>}
      {children}
    </div>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-[0.875rem] leading-[1.6] font-medium text-(--text-secondary)">
        {label}
      </span>
      <span className="text-[0.95rem] font-semibold text-(--text-primary)">{value}</span>
    </div>
  );
}

type Props = { homework: Homework; submission: Submission; onClose: () => void };

export default function HomeworkDetailsModal({ homework, submission, onClose }: Props) {
  const type = homework.submissionType;
  return (
    <Modal onClose={onClose}>
      <ModalHeader title="Homework Details" onClose={onClose} />

      <div className={MODAL_BODY}>
        <h3 className="mb-2 text-[1.25rem] font-bold text-(--text-primary)">{homework.title}</h3>
        <p className="mb-8 leading-[1.6] text-(--text-secondary)">{homework.description}</p>

        <Section title="Submission Information">
          <div className="grid grid-cols-[1fr_1fr] gap-4 max-md:grid-cols-[1fr]">
            <Info label="Due Date:" value={longDate(homework.dueDate)} />
            <Info label="Submitted:" value={longDate(submission.submittedAt, true)} />
            <Info label="Type:" value={SUBMISSION_TYPES[type]} />
          </div>
        </Section>

        {type === "text" && submission.content && (
          <Section title="Your Response">
            <div className={`${BOX} p-5`}>{submission.content}</div>
          </Section>
        )}

        {type === "file" && submission.content && (
          <Section title="Submitted File">
            <div className={`${BOX} flex items-center gap-4 px-5 py-4`}>
              <span className="text-[40px]">📎</span>
              <span className="text-[0.95rem] leading-[1.6] font-semibold text-[#1a1a1a] dark:text-[#f9fafb]">
                {submission.content}
              </span>
            </div>
          </Section>
        )}

        {submission.feedback ? (
          <div className="flex flex-col gap-3 rounded-lg border border-[#86efac] bg-[#f0fdf4] p-6 dark:bg-[rgba(16,185,129,0.12)]">
            <h4 className="mb-4 text-[1rem] font-semibold text-(--text-primary)">
              Instructor Feedback
            </h4>
            <div>
              <p className="mb-2">{submission.feedback}</p>
              {submission.feedbackAt && (
                <p className="mb-2 text-[0.875rem] italic">
                  Received: {longDate(submission.feedbackAt)}
                </p>
              )}
            </div>
          </div>
        ) : (
          <Section>
            <div className="flex flex-col items-center gap-2 rounded-lg border border-[#fbbf24] bg-[#fef3c7] p-6 text-center dark:bg-[rgba(251,191,36,0.12)]">
              <span className="text-[2rem]">⏳</span>
              <p>Waiting for instructor feedback...</p>
            </div>
          </Section>
        )}
      </div>

      <ModalFooter>
        <button type="button" onClick={onClose} className={BTN_PRIMARY}>
          Close
        </button>
      </ModalFooter>
    </Modal>
  );
}
