import { useState } from "react";
import { toast } from "sonner";
import { CheckCircle } from "@phosphor-icons/react";

import InfoBanner from "@/components/InfoBanner";
import Modal, { MODAL_BODY, ModalFooter, ModalHeader } from "@/components/Modal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { BTN_LIP } from "@/lib/styles";
import { cn } from "@/lib/utils";
import { type Homework, type Submission, SUBMISSION_TYPES, longDate } from "@/lib/homework";

type Props = { homework: Homework; onClose: () => void; onSubmit: (s: Submission) => void };

export default function HomeworkSubmissionModal({ homework, onClose, onSubmit }: Props) {
  const [text, setText] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const type = homework.submissionType;

  const submit = () => {
    if (type === "text" && !text.trim())
      return toast.error("Please enter your response before submitting");
    if (type === "file" && !file) return toast.error("Please select a file to upload");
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
      <Modal onClose={onClose} className="sm:max-w-[400px]">
        <div className="flex flex-col items-center gap-2 px-8 py-12 text-center">
          <CheckCircle aria-hidden="true" weight="duotone" size={56} className="text-(--brand)" />
          <h2>Homework Submitted!</h2>
          <p className="text-(--muted-ink)">Your instructor will review it soon.</p>
        </div>
      </Modal>
    );
  }

  return (
    <Modal onClose={onClose}>
      <ModalHeader title="Submit Homework" onClose={onClose} />

      <div className={MODAL_BODY}>
        <div className="flex flex-col gap-2">
          <h3>{homework.title}</h3>
          <p className="text-(--muted-ink)">{homework.description}</p>
        </div>

        <div className="flex gap-6 rounded-[0.875rem] bg-(--surface-2) p-4 text-[0.9375rem] text-(--muted-ink) max-md:flex-col max-md:gap-2">
          <span>Due: {longDate(homework.dueDate)}</span>
          <span>Type: {SUBMISSION_TYPES[type]}</span>
        </div>

        {type === "text" && (
          <div className="flex flex-col gap-2">
            <Label htmlFor="text-response">Your Response *</Label>
            <Textarea
              id="text-response"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Type your response here..."
              rows={8}
              className="min-h-[200px]"
            />
          </div>
        )}

        {type === "file" && (
          <div className="flex flex-col gap-2">
            <Label htmlFor="file-upload">Upload File *</Label>
            <Input
              id="file-upload"
              type="file"
              onChange={(e) => e.target.files?.[0] && setFile(e.target.files[0])}
            />
            {file && <p className="text-[0.9375rem] text-(--muted-ink)">Selected: {file.name}</p>}
          </div>
        )}

        {type === "checkmark" && (
          <p className="rounded-[0.875rem] bg-(--color-success-light) p-5 text-center">
            Click submit to mark this assignment as complete
          </p>
        )}

        <InfoBanner>Your instructor will be notified when you submit this homework</InfoBanner>
      </div>

      <ModalFooter>
        <Button
          type="button"
          variant="outline"
          onClick={onClose}
          disabled={submitting}
          className={cn(BTN_LIP.outline, BTN_LIP.lg)}
        >
          Cancel
        </Button>
        <Button
          type="button"
          onClick={submit}
          disabled={submitting}
          className={cn(BTN_LIP.default, BTN_LIP.lg)}
        >
          {submitting ? "Submitting..." : "Submit Homework"}
        </Button>
      </ModalFooter>
    </Modal>
  );
}
