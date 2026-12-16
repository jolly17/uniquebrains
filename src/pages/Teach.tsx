import { Link } from "react-router-dom";

import { PageContainer, PageField } from "@/components/page";
import SEO from "@/components/SEO";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useAuth } from "@/context/AuthContext";
import { HEADING, TAP, TEXT_LINK } from "@/lib/styles";

const EXPECT = [
  {
    title: "Free or paid courses",
    text: "Offer classes free to the community or set a price that works for you.",
  },
  {
    title: "Flexible schedule",
    text: "Teach when it fits your week, with no minimum hours or rigid terms.",
  },
  {
    title: "Live sessions or self-paced",
    text: "Run interactive live classes or share lessons learners can follow at their own pace.",
  },
  {
    title: "Supportive community",
    text: "Connect with neurodivergent learners and families who value different ways of learning.",
  },
];

const CAPABILITIES = [
  {
    title: "Create courses",
    text: "Publish clear course pages with topics, age groups, and lesson details.",
  },
  {
    title: "Manage sessions",
    text: "Schedule upcoming classes and keep session times organized in one place.",
  },
  {
    title: "Message students",
    text: "Answer questions and stay in touch with enrolled learners and families.",
  },
  {
    title: "Get reviews",
    text: "Receive feedback from students so new families know what to expect.",
  },
];

export default function Teach() {
  const { user } = useAuth();

  return (
    <>
      <SEO
        title="Teach on UniqueBrains | UniqueBrains"
        description="Share your skills, creativity, or passion with neurodivergent learners and their families."
      />

      <PageField
        sectionId="courses"
        title="Teach on UniqueBrains"
        description="Share your skills, creativity, or passion with neurodivergent learners and their families."
      >
        <Button asChild size="pill">
          <Link to={user ? "/teach/create-course" : "/register?next=%2Fteach%2Fcreate-course"}>
            {user ? "Create your first course" : "Sign up to start teaching"}
          </Link>
        </Button>
        <Link to="/courses" className={`${TEXT_LINK} ${TAP}`}>
          Browse existing courses
        </Link>
      </PageField>

      <PageContainer>
        <div className="grid gap-8 md:grid-cols-2">
          <Card variant="panel" className="p-7 md:p-8">
            <h2 className={HEADING}>What to expect</h2>
            <ul className="mt-6 space-y-4">
              {EXPECT.map((item) => (
                <li key={item.title} className="text-lg leading-relaxed">
                  <strong className="block">{item.title}</strong>
                  <span className="text-muted-foreground">{item.text}</span>
                </li>
              ))}
            </ul>
          </Card>

          <Card variant="panel" className="p-7 md:p-8">
            <h2 className={HEADING}>What you can do</h2>
            <ul className="mt-6 space-y-4">
              {CAPABILITIES.map((item) => (
                <li key={item.title} className="text-lg leading-relaxed">
                  <strong className="block">{item.title}</strong>
                  <span className="text-muted-foreground">{item.text}</span>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </PageContainer>
    </>
  );
}
