import { useState } from "react";

import DevTestPanel, { LoginPrompt, type TestResult } from "@/components/DevTestPanel";
import { useAuth } from "@/context/AuthContext";
import { createCourse, getCourseStats, getInstructorCourses } from "@/services/courseService";
import { createHomework } from "@/services/homeworkService";
import { createResource } from "@/services/resourceService";
import { sendMessage } from "@/services/messageService";

// dev-only page at /test-backend. creates real rows, so clean up after
export default function BackendTestComponent() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<TestResult[]>([]);
  const [error, setError] = useState("");

  const add = (test: string, msg: string) =>
    setResults((prev) => [
      ...prev,
      { test, result: msg, timestamp: new Date().toLocaleTimeString() },
    ]);

  const runAll = async () => {
    if (!user) return setError("Please log in as an instructor first");
    setLoading(true);
    setError("");
    setResults([]);

    try {
      add("Creating course...", "Starting");
      const course = await createCourse(
        {
          title: "Backend Test Course",
          description: "This course tests the backend integration",
          category: "parenting",
          courseType: "group",
          sessionDuration: 60,
          enrollmentLimit: 10,
          isSelfPaced: false,
          startDate: "2024-02-01",
          sessionTime: "10:00",
          selectedDays: ["Monday", "Wednesday"],
          hasEndDate: true,
          endDate: "2024-04-01",
        },
        user,
      );
      add("Course Creation", `✅ Success: ${course.course.title}`);
      const courseId = course.course.id;

      add("Creating homework...", "Starting");
      const homework = await createHomework(
        courseId,
        {
          title: "Test Assignment",
          description: "This is a test assignment",
          due_date: "2024-02-08T23:59:59Z",
          points: 100,
          submission_type: "text",
          is_published: true,
        },
        user.id,
      );
      add("Homework Creation", `✅ Success: ${homework.title}`);

      add("Creating resource...", "Starting");
      const resource = await createResource(
        courseId,
        {
          title: "Test Resource",
          description: "This is a test resource",
          resource_type: "link",
          link_url: "https://example.com/test.pdf",
        },
        user.id,
      );
      add("Resource Creation", `✅ Success: ${resource.title}`);

      add("Sending message...", "Starting");
      await sendMessage(
        courseId,
        {
          content: "This is a test message from the backend integration test.",
          is_announcement: false,
        },
        user.id,
      );
      add("Message Sending", "✅ Success: Message sent");

      add("Fetching courses...", "Starting");
      const courses = await getInstructorCourses(user.id);
      add("Fetch Courses", `✅ Success: Found ${courses.length} courses`);

      add("Getting statistics...", "Starting");
      const stats = await getCourseStats(user.id);
      add("Course Statistics", `✅ Success: ${stats.totalCourses} total courses`);

      add("All Tests", "🎉 All tests completed successfully!");
    } catch (err) {
      console.error("Test failed:", err);
      const msg = (err as Error).message;
      setError(msg);
      add("Test Failed", `❌ Error: ${msg}`);
    } finally {
      setLoading(false);
    }
  };

  if (!user) {
    return (
      <LoginPrompt title="Backend Integration Test">
        Please log in as an instructor to test the backend integration.
      </LoginPrompt>
    );
  }

  return (
    <DevTestPanel
      title="🧪 Backend Integration Test"
      border="border-[#3b82f6]"
      button="bg-[#3b82f6]"
      runLabel="Run All Tests"
      runningLabel="Running Tests..."
      loading={loading}
      onRun={runAll}
      onClear={() => {
        setResults([]);
        setError("");
      }}
      user={user}
      error={error}
      results={results}
      resultsTitle="Test Results:"
      resultsClass="max-h-[400px]"
      infoClass="border-[#bae6fd] bg-[#f0f9ff]"
      info={
        <>
          <h4>What this test does:</h4>
          <ul>
            <li>✅ Creates a test course with sessions</li>
            <li>✅ Creates a homework assignment</li>
            <li>✅ Creates a course resource</li>
            <li>✅ Sends a test message</li>
            <li>✅ Fetches instructor courses</li>
            <li>✅ Gets course statistics</li>
          </ul>
          <p>
            <strong>Note:</strong> This creates real data in your database. You may want to delete
            the test course afterward.
          </p>
        </>
      }
    />
  );
}
