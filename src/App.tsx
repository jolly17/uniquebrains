import { ConfirmHost } from "@/components/confirm";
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
import Layout from "@/components/Layout";
import ScrollToTop from "@/components/ScrollToTop";
import { useTheme } from "@/components/theme-provider";
import { Toaster } from "@/components/ui/sonner";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import { supabase } from "@/lib/supabase";
import LandingPage from "@/pages/LandingPage";
import { trackPageView } from "@/utils/analytics";

// pages load on demand so the first visit only downloads the landing page
const AdminAnalytics = lazy(() => import("@/pages/admin/AdminAnalytics"));
const AdminCareResources = lazy(() => import("@/pages/admin/AdminCareResources"));
const AdminCourses = lazy(() => import("@/pages/admin/AdminCourses"));
const AdminDashboard = lazy(() => import("@/pages/admin/AdminDashboard"));
const AdminEnrollments = lazy(() => import("@/pages/admin/AdminEnrollments"));
const AdminInstructors = lazy(() => import("@/pages/admin/AdminInstructors"));
const AdminLayout = lazy(() => import("@/pages/admin/AdminLayout"));
const AdminSessions = lazy(() => import("@/pages/admin/AdminSessions"));
const AdminStudents = lazy(() => import("@/pages/admin/AdminStudents"));
const AdminTopics = lazy(() => import("@/pages/admin/AdminTopics"));
const AskQuestion = lazy(() => import("@/pages/AskQuestion"));
const AuthCallback = lazy(() =>
  import("@/pages/AuthCallback").then((m) => ({ default: m.AuthCallback })),
);
const BackendTestComponent = lazy(() => import("@/components/BackendTestComponent"));
const CareTimeline = lazy(() => import("@/pages/CareTimeline"));
const Community = lazy(() => import("@/pages/Community"));
const Content = lazy(() => import("@/pages/Content"));
const CourseDetail = lazy(() => import("@/pages/CourseDetail"));
const Courses = lazy(() => import("@/pages/Courses"));
const CreateCourse = lazy(() => import("@/pages/CreateCourse"));
const CreateTopic = lazy(() => import("@/pages/CreateTopic"));
const EditCourse = lazy(() => import("@/pages/EditCourse"));
const ForgotPassword = lazy(() => import("@/pages/ForgotPassword"));
const HygieneGuide = lazy(() => import("@/pages/HygieneGuide"));
const InstructorProfile = lazy(() => import("@/pages/InstructorProfile"));
const Login = lazy(() => import("@/pages/Login"));
const ManageCourse = lazy(() => import("@/pages/ManageCourse"));
const ManageSessions = lazy(() => import("@/pages/ManageSessions"));
const ManageStudents = lazy(() => import("@/pages/ManageStudents"));
const MilestonePage = lazy(() => import("@/pages/MilestonePage"));
const MyCourses = lazy(() => import("@/pages/MyCourses"));
const MyCoursesUnified = lazy(() => import("@/pages/MyCoursesUnified"));
const Neurodiversity = lazy(() => import("@/pages/Neurodiversity"));
const Onboarding = lazy(() => import("@/pages/Onboarding"));
const PrivacyPolicy = lazy(() => import("@/pages/Privacy"));
const QuestionDetail = lazy(() => import("@/pages/QuestionDetail"));
const RLSSecurityTest = lazy(() => import("@/components/RLSSecurityTest"));
const Register = lazy(() => import("@/pages/Register"));
const ResetPassword = lazy(() => import("@/pages/ResetPassword"));
const RoleSelection = lazy(() => import("@/pages/RoleSelection"));
const SensoryDifferences = lazy(() => import("@/pages/SensoryDifferences"));
const StudentCourseView = lazy(() => import("@/pages/StudentCourseView"));
const StudentProfile = lazy(() => import("@/pages/StudentProfile"));
const TermsOfService = lazy(() => import("@/pages/TermsOfService"));
const TopicDetail = lazy(() => import("@/pages/TopicDetail"));
const ResourceDetailPage = lazy(() => import("@/pages/ResourceDetailPage"));

if (import.meta.env.DEV) {
  import("@/utils/fixProfile");
}

type Portal = "teach" | "learn";

function ProtectedRoute({
  children,
  requirePortal,
}: {
  children: ReactNode;
  requirePortal?: Portal;
}) {
  const { user, profile, availablePortals, loading } = useAuth();
  // wait for the session check before deciding, renders nothing meanwhile
  if (loading) return null;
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
                <Suspense fallback={null}>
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
      <ConfirmHost />
    </AuthProvider>
  );
}
