import { lazy, Suspense, useEffect, type ReactNode } from "react";
import {
  Navigate,
  Route,
  BrowserRouter as Router,
  Routes,
  useLocation,
  useNavigate,
} from "react-router-dom";

import AdminRoute from "@/components/AdminRoute";
import BackendTestComponent from "@/components/BackendTestComponent";
import Layout from "@/components/Layout";
import RLSSecurityTest from "@/components/RLSSecurityTest";
import ScrollToTop from "@/components/ScrollToTop";
import { useTheme } from "@/components/theme-provider";
import { Toaster } from "@/components/ui/sonner";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import { supabase } from "@/lib/supabase";
import AdminAnalytics from "@/pages/admin/AdminAnalytics";
import AdminCareResources from "@/pages/admin/AdminCareResources";
import AdminCourses from "@/pages/admin/AdminCourses";
import AdminDashboard from "@/pages/admin/AdminDashboard";
import AdminEnrollments from "@/pages/admin/AdminEnrollments";
import AdminInstructors from "@/pages/admin/AdminInstructors";
import AdminLayout from "@/pages/admin/AdminLayout";
import AdminSessions from "@/pages/admin/AdminSessions";
import AdminStudents from "@/pages/admin/AdminStudents";
import AdminTopics from "@/pages/admin/AdminTopics";
import AskQuestion from "@/pages/AskQuestion";
import { AuthCallback } from "@/pages/AuthCallback";
import CareTimeline from "@/pages/CareTimeline";
import Community from "@/pages/Community";
import Content from "@/pages/Content";
import CourseDetail from "@/pages/CourseDetail";
import Courses from "@/pages/Courses";
import CreateCourse from "@/pages/CreateCourse";
import CreateTopic from "@/pages/CreateTopic";
import EditCourse from "@/pages/EditCourse";
import ForgotPassword from "@/pages/ForgotPassword";
import HygieneGuide from "@/pages/HygieneGuide";
import InstructorProfile from "@/pages/InstructorProfile";
import LandingPage from "@/pages/LandingPage";
import Login from "@/pages/Login";
import ManageCourse from "@/pages/ManageCourse";
import ManageSessions from "@/pages/ManageSessions";
import ManageStudents from "@/pages/ManageStudents";
import MilestonePage from "@/pages/MilestonePage";
import MyCourses from "@/pages/MyCourses";
import MyCoursesUnified from "@/pages/MyCoursesUnified";
import Neurodiversity from "@/pages/Neurodiversity";
import Onboarding from "@/pages/Onboarding";
import PrivacyPolicy from "@/pages/Privacy";
import QuestionDetail from "@/pages/QuestionDetail";
import Register from "@/pages/Register";
import ResetPassword from "@/pages/ResetPassword";
import RoleSelection from "@/pages/RoleSelection";
import SensoryDifferences from "@/pages/SensoryDifferences";
import StudentCourseView from "@/pages/StudentCourseView";
import StudentProfile from "@/pages/StudentProfile";
import TermsOfService from "@/pages/TermsOfService";
import TopicDetail from "@/pages/TopicDetail";
import { trackPageView } from "@/utils/analytics";

const ResourceDetailPage = lazy(() => import("@/pages/ResourceDetailPage"));

if (import.meta.env.DEV) {
  import("@/utils/fixProfile.js");
}

type Portal = "teach" | "learn";

function ProtectedRoute({
  children,
  requirePortal,
}: {
  children: ReactNode;
  requirePortal?: Portal;
}) {
  const { user, profile, availablePortals } = useAuth();
  if (!user) return <Navigate to="/login" />;
  if (requirePortal && !availablePortals.includes(requirePortal)) {
    return <Navigate to={`/${profile?.role === "instructor" ? "teach" : "learn"}/dashboard`} />;
  }
  return children;
}

function AnalyticsTracker() {
  const location = useLocation();
  useEffect(() => {
    trackPageView(location.pathname + location.search);
  }, [location]);
  return null;
}

// the reset email lands on / (supabase drops the path). once the client swaps the ?code= for a
// session we catch PASSWORD_RECOVERY and send them to the reset page. ForgotPassword sets the flag
function PasswordRecoveryDetector() {
  const navigate = useNavigate();

  useEffect(() => {
    const pending = localStorage.getItem("password_recovery_pending") === "true";
    if (!pending) return;

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event: string) => {
      if (event === "PASSWORD_RECOVERY" || event === "SIGNED_IN") {
        localStorage.removeItem("password_recovery_pending");
        subscription.unsubscribe();
        navigate("/auth/reset-password", { replace: true });
      }
    });

    return () => subscription?.unsubscribe();
  }, [navigate]);

  return null;
}

const guard = (el: ReactNode, portal?: Portal) => (
  <ProtectedRoute requirePortal={portal}>{el}</ProtectedRoute>
);
const to = (path: string) => <Navigate to={path} replace />;

export default function App() {
  const { theme } = useTheme();

  return (
    <AuthProvider>
      <Router>
        <AnalyticsTracker />
        <PasswordRecoveryDetector />
        <ScrollToTop />
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/auth/reset-password" element={<ResetPassword />} />
          <Route path="/auth/callback" element={<AuthCallback />} />
          <Route path="/onboarding" element={<Onboarding />} />
          <Route path="/role-selection" element={<RoleSelection />} />

          <Route path="/" element={<Layout />}>
            <Route index element={<LandingPage />} />
            <Route path="courses" element={<Courses />} />
            <Route path="courses/:courseId" element={<CourseDetail />} />
            <Route path="instructor/:instructorId" element={<InstructorProfile />} />
            <Route path="courses/:courseId/edit" element={guard(<EditCourse />)} />
            <Route path="courses/my-courses" element={guard(<MyCoursesUnified />)} />

            <Route path="marketplace" element={to("/courses")} />
            <Route path="privacy-policy" element={<PrivacyPolicy />} />
            <Route path="terms-of-service" element={<TermsOfService />} />
            <Route path="content" element={<Content />} />
            <Route path="content/neurodiversity" element={<Neurodiversity />} />
            <Route path="content/sensory-differences" element={<SensoryDifferences />} />
            <Route path="content/hygiene-guide" element={<HygieneGuide />} />
            <Route path="neurodiversity" element={to("/content")} />
            <Route path="community" element={<Community />} />
            <Route path="community/create-topic" element={<CreateTopic />} />
            <Route path="community/:slug" element={<TopicDetail />} />
            <Route path="community/:slug/ask" element={<AskQuestion />} />
            <Route path="community/:slug/question/:id" element={<QuestionDetail />} />

            <Route path="care" element={<CareTimeline />} />
            <Route path="care/:milestone" element={<MilestonePage />} />
            <Route
              path="care/:milestone/:resourceId"
              element={
                <Suspense fallback={<div>Loading...</div>}>
                  <ResourceDetailPage />
                </Suspense>
              }
            />

            <Route path="teach">
              <Route path="dashboard" element={to("/courses/my-courses")} />
              <Route path="marketplace" element={guard(<Courses />, "teach")} />
              <Route path="my-courses" element={to("/courses/my-courses")} />
              <Route path="create-course" element={guard(<CreateCourse />, "teach")} />
              <Route path="sessions/:courseId" element={guard(<ManageSessions />, "teach")} />
              <Route path="course/:courseId/manage" element={guard(<ManageCourse />, "teach")} />
            </Route>

            <Route path="learn">
              <Route path="dashboard" element={to("/courses/my-courses")} />
              <Route path="marketplace" element={guard(<Courses />, "learn")} />
              <Route path="my-courses" element={to("/courses/my-courses")} />
              <Route path="course/:courseId/view" element={guard(<StudentCourseView />, "learn")} />
              <Route path="onboarding" element={guard(<Onboarding />, "learn")} />
              <Route path="manage-students" element={guard(<ManageStudents />, "learn")} />
            </Route>

            {/* legacy urls, keep them working */}
            <Route path="my-courses" element={guard(<MyCourses />)} />
            <Route path="manage-students" element={guard(<ManageStudents />)} />
            <Route path="instructor/dashboard" element={to("/teach/dashboard")} />
            <Route path="instructor/create-course" element={to("/teach/create-course")} />

            <Route path="profile" element={guard(<StudentProfile />)} />
            <Route path="test-backend" element={guard(<BackendTestComponent />, "teach")} />
            <Route path="test-security" element={guard(<RLSSecurityTest />)} />
          </Route>

          <Route
            path="/admin"
            element={
              <AdminRoute>
                <AdminLayout />
              </AdminRoute>
            }
          >
            <Route index element={<AdminDashboard />} />
            <Route path="analytics" element={<AdminAnalytics />} />
            <Route path="courses" element={<AdminCourses />} />
            <Route path="instructors" element={<AdminInstructors />} />
            <Route path="students" element={<AdminStudents />} />
            <Route path="enrollments" element={<AdminEnrollments />} />
            <Route path="topics" element={<AdminTopics />} />
            <Route path="sessions" element={<AdminSessions />} />
            <Route path="care-resources" element={<AdminCareResources />} />
          </Route>
        </Routes>
      </Router>
      <Toaster theme={theme} />
    </AuthProvider>
  );
}
