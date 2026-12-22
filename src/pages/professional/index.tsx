import { useState } from "react";
import { Link } from "react-router-dom";

import { Card, CardContent } from "@/components/ui/card";
import { useAuth } from "@/context/AuthContext";
import { HEADING } from "@/lib/styles";
import type { CreatePracticeValues } from "@/schema/professional";
import type { SimilarResource } from "@/services/professionalService";
import { trackEvent } from "@/utils/analytics";

import { AddPracticeStep } from "./components/AddPracticeStep";
import { CredentialsStep } from "./components/CredentialsStep";
import { FindPracticeStep } from "./components/FindPracticeStep";
import { LinkPracticeStep } from "./components/LinkPracticeStep";
import { StepRail, type WizardStep } from "./components/StepRail";
import { SubmittedStep } from "./components/SubmittedStep";

export default function ProfessionalApply() {
  const { user } = useAuth();
  const [step, setStep] = useState<WizardStep>(1);
  const [step1View, setStep1View] = useState<"find" | "add">("find");
  const [mode, setMode] = useState<"claim" | "join" | "create">("claim");
  const [selectedResource, setSelectedResource] = useState<SimilarResource | null>(null);
  const [newPractice, setNewPractice] = useState<CreatePracticeValues | null>(null);
  const [addInitial, setAddInitial] = useState<Partial<CreatePracticeValues> | undefined>(undefined);
  const [submitted, setSubmitted] = useState<{ emailSent: boolean } | null>(null);

  if (!user) return null;

  const practiceName = selectedResource?.name ?? newPractice?.name ?? "your practice";

  const handleSelectExisting = (resource: SimilarResource, nextMode: "claim" | "join") => {
    setSelectedResource(resource);
    setNewPractice(null);
    setMode(nextMode);
    if (nextMode === "claim") trackEvent("claim_started");
    setStep(2);
  };

  const handleStartAddNew = (name: string, city: string, milestone?: string) => {
    trackEvent("practice_create_started");
    setAddInitial({
      name,
      city,
      milestone: milestone as CreatePracticeValues["milestone"] | undefined,
    });
    setStep1View("add");
  };

  const handleAddComplete = (values: CreatePracticeValues) => {
    setNewPractice(values);
    setSelectedResource(null);
    setMode("create");
    setStep(2);
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <div className="mb-6">
        <h1 className={HEADING}>Join as a verified professional</h1>
        <p className="mt-2 text-base text-muted-foreground">
          Connect to your practice, verify your licence, and earn a{" "}
          <Link to="/verification" className="font-semibold underline underline-offset-4">
            Verified professional
          </Link>{" "}
          badge.
        </p>
      </div>

      <Card variant="panel">
        <CardContent className="p-6 sm:p-8">
          {!submitted && (
            <StepRail
              current={step}
              onSelect={(target) => {
                if (target < step) setStep(target);
              }}
            />
          )}

          {submitted ? (
            <SubmittedStep practiceName={practiceName} emailSent={submitted.emailSent} />
          ) : step === 1 ? (
            step1View === "find" ? (
              <FindPracticeStep
                onSelectExisting={handleSelectExisting}
                onAddNew={handleStartAddNew}
              />
            ) : (
              <AddPracticeStep
                initialValues={newPractice ?? addInitial}
                onBackToSearch={() => setStep1View("find")}
                onSelectExisting={handleSelectExisting}
                onComplete={handleAddComplete}
              />
            )
          ) : step === 2 ? (
            <CredentialsStep
              userId={user.id}
              organizationName={selectedResource?.name ?? newPractice?.name}
              onBack={() => setStep(1)}
              onComplete={() => setStep(3)}
            />
          ) : (
            <LinkPracticeStep
              userId={user.id}
              mode={mode}
              selectedResource={selectedResource}
              newPractice={newPractice}
              onBack={() => setStep(2)}
              onSubmitted={(result) => setSubmitted(result)}
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
