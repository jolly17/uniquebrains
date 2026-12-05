import type { ReactNode } from "react";
import { Hourglass } from "@phosphor-icons/react";

import { Button } from "@/components/ui/button";
import Modal, { MODAL_BODY, ModalFooter, ModalHeader } from "@/components/Modal";
import { BTN_LIP, NOTE } from "@/lib/styles";
import { cn } from "@/lib/utils";
import { type Homework, type Submission, SUBMISSION_TYPES, longDate } from "@/lib/homework";

const BOX = "rounded-[0.875rem] bg-(--surface-2)";

function Section({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-4">
      {title && <h4>{title}</h4>}
      {children}
    </div>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-[0.9375rem] font-medium text-(--muted-ink)">{label}</span>
      <span className="text-base font-extrabold text-(--ink)">{value}</span>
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
        <div className="flex flex-col gap-2">
          <h3>{homework.title}</h3>
          <p className="text-(--muted-ink)">{homework.description}</p>
        </div>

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
            <div className={`${BOX} px-5 py-4`}>
              <span className="font-extrabold text-(--ink)">{submission.content}</span>
            </div>
          </Section>
        )}

        {submission.feedback ? (
          <div className="flex flex-col gap-2 rounded-[0.875rem] bg-(--color-success-light) p-5">
            <h4>Instructor Feedback</h4>
            <p>{submission.feedback}</p>
            {submission.feedbackAt && (
              <p className="text-[0.9375rem] text-(--muted-ink)">
                Received: {longDate(submission.feedbackAt)}
              </p>
            )}
          </div>
        ) : (
          <p
            className={cn(
              NOTE,
              "flex flex-col items-center gap-2 bg-(--color-warning-light) p-5 text-center",
            )}
          >
            <Hourglass aria-hidden="true" weight="duotone" size={32} />
            Waiting for instructor feedback...
          </p>
        )}
      </div>

      <ModalFooter>
        <Button type="button" onClick={onClose} className={cn(BTN_LIP.default, BTN_LIP.lg)}>
          Close
        </Button>
      </ModalFooter>
    </Modal>
  );
}
