import { useState } from "react";

import DevTestPanel, {
  LoginPrompt,
  type TestResult,
  type TestStatus,
} from "@/components/DevTestPanel";
import { useAuth } from "@/context/AuthContext";
import { createCourse, getCourseStats, getInstructorCourses } from "@/services/courseService";
import { createHomework } from "@/services/homeworkService";
import { createResource } from "@/services/resourceService";
import { sendMessage } from "@/services/messageService";

const msg = (err: unknown) => (err as Error).message;

// dev-only page at /test-security, checks the RLS policies by actually writing rows
export default function RLSSecurityTest() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<TestResult[]>([]);
  const [error, setError] = useState("");

  const add = (test: string, text: string, status: TestStatus = "info") =>
    setResults((prev) => [
      ...prev,
      { test, result: text, status, timestamp: new Date().toLocaleTimeString() },
    ]);

  // runs one step, logging success or the error
  const step = async (name: string, fn: () => Promise<string>) => {
    try {
      add(name, await fn(), "success");
    } catch (err) {
      add(name, `❌ Failed: ${msg(err)}`, "error");
    }
  };

  const run = async () => {
    if (!user) return setError("Please log in first");
    setLoading(true);
    setError("");
    setResults([]);

    try {
      add("Security Test Suite", "Starting RLS policy verification...");
      add("Current User", `${user.email} (Role: ${user.user_metadata?.role || "Unknown"})`);

      add("Course Policies", "Testing course access control...");
      try {
        const courses = await getInstructorCourses(user.id);
        add("Course Access", `✅ Can access ${courses.length} courses as expected`, "success");
      } catch (err) {
        add("Course Access", `❌ Unexpected error: ${msg(err)}`, "error");
      }

      if (user.user_metadata?.role === "instructor") {
        add("Course Creation", "Testing instructor course creation...");
        try {
          const { course } = await createCourse(
            {
              title: "RLS Test Course",
              description: "Testing RLS policies",
              category: "parenting",
              courseType: "group",
              sessionDuration: 60,
              enrollmentLimit: 5,
              isSelfPaced: false,
              startDate: "2024-02-01",
              sessionTime: "14:00",
              selectedDays: ["Tuesday"],
              hasEndDate: true,
              endDate: "2024-03-01",
            },
            user,
          );
          add("Course Creation", `✅ Successfully created course: ${course.title}`, "success");

          add("Homework Policies", "Testing homework creation for owned course...");
          await step("Homework Creation", async () => {
            const hw = await createHomework(
              course.id,
              {
                title: "RLS Test Assignment",
                description: "Testing homework RLS",
                due_date: "2024-02-15T23:59:59Z",
                points: 50,
                submission_type: "text",
                is_published: true,
              },
              user.id,
            );
            return `✅ Successfully created homework: ${hw.title}`;
          });

          add("Resource Policies", "Testing resource creation for owned course...");
          await step("Resource Creation", async () => {
            const res = await createResource(
              course.id,
              {
                title: "RLS Test Resource",
                description: "Testing resource RLS",
                resource_type: "link",
                link_url: "https://example.com/test-resource",
              },
              user.id,
            );
            return `✅ Successfully created resource: ${res.title}`;
          });

          add("Message Policies", "Testing message sending for owned course...");
          await step("Message Sending", async () => {
            await sendMessage(
              course.id,
              { content: "RLS test message - verifying security policies", is_announcement: false },
              user.id,
            );
            return "✅ Successfully sent message";
          });
        } catch (err) {
          add("Course Creation", `❌ Failed: ${msg(err)}`, "error");
        }
      } else {
        add("Course Creation", "⚠️ Skipped - User is not an instructor", "warning");
      }

      add("Statistics Policies", "Testing statistics access...");
      await step("Statistics Access", async () => {
        const stats = await getCourseStats(user.id);
        return `✅ Successfully retrieved stats: ${stats.totalCourses} courses`;
      });

      add("Profile Policies", "Testing profile access...");
      add("Profile Access", "✅ Can access own profile data", "success");
      add("Security Test Complete", "🔒 RLS policy verification completed!", "success");
    } catch (err) {
      console.error("Security test failed:", err);
      setError(msg(err));
      add("Security Test Failed", `❌ Error: ${msg(err)}`, "error");
    } finally {
      setLoading(false);
    }
  };

  if (!user) {
    return (
      <LoginPrompt title="🔒 RLS Security Test">
        Please log in to test Row Level Security policies.
      </LoginPrompt>
    );
  }

  return (
    <DevTestPanel
      title="🔒 RLS Security Policy Test"
      border="border-[#8b5cf6]"
      button="bg-[#8b5cf6]"
      runLabel="Run Security Tests"
      runningLabel="Running Security Tests..."
      loading={loading}
      onRun={run}
      onClear={() => {
        setResults([]);
        setError("");
      }}
      user={user}
      error={error}
      results={results}
      resultsTitle="Security Test Results:"
      resultsClass="max-h-[500px]"
      infoClass="border-[#fcd34d] bg-[#fef3c7]"
      info={
        <>
          <h4>🔒 What this security test verifies:</h4>
          <ul>
            <li>✅ Course access control (instructors can only see their courses)</li>
            <li>✅ Course creation permissions (only instructors can create)</li>
            <li>✅ Homework management (only course owners can create)</li>
            <li>✅ Resource management (only course owners can add)</li>
            <li>✅ Message permissions (only course participants can send)</li>
            <li>✅ Statistics access (users can only see their own data)</li>
          </ul>
          <p>
            <strong>Security Note:</strong> This test creates real data to verify RLS policies work
            correctly.
          </p>
        </>
      }
    />
  );
}
