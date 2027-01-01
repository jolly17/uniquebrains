import { lazy, Suspense, useEffect, type ReactNode } from "react";
import {
  Navigate,
  Route,
  BrowserRouter as Router,
  Routes,
  useLocation,
  useNavigate,
  useParams,
} from "react-router-dom";

import AdminRoute from "@/components/AdminRoute";
import { IdentityIntroModal } from "@/components/IdentityIntroModal";
import Layout from "@/components/Layout";
import ScrollToTop from "@/components/ScrollToTop";
import { useTheme } from "@/components/theme-provider";
import { Toaster } from "@/components/ui/sonner";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import { clearRecovery, isRecoveryPending } from "@/lib/passwordRecovery";
import { supabase } from "@/lib/supabase";
import LandingPage from "@/pages/LandingPage";
import { cleanPath, trackPageView } from "@/utils/analytics";

// pages load on demand so the first visit only downloads the landing page
const AdminAnalytics = lazy(() => import("@/pages/admin/analytics"));
const AdminBenefits = lazy(() => import("@/pages/admin/benefits"));
const AdminCareResources = lazy(() => import("@/pages/admin/care-resources"));
const AdminCourses = lazy(() => import("@/pages/admin/courses"));
const AdminDashboard = lazy(() => import("@/pages/admin/dashboard"));
const AdminEnrollments = lazy(() => import("@/pages/admin/enrollments"));
const AdminInstructors = lazy(() => import("@/pages/admin/instructors"));
const AdminClaims = lazy(() => import("@/pages/admin/claims"));
const AdminLayout = lazy(() => import("@/pages/admin/layout"));
const AdminReports = lazy(() => import("@/pages/admin/reports"));
const AdminSessions = lazy(() => import("@/pages/admin/sessions"));
const AdminStudents = lazy(() => import("@/pages/admin/students"));
const AdminTopics = lazy(() => import("@/pages/admin/topics"));
const AskQuestion = lazy(() => import("@/pages/AskQuestion"));
const AuthCallback = lazy(() =>
  import("@/pages/AuthCallback").then((m) => ({ default: m.AuthCallback })),
);
const Benefits = lazy(() => import("@/pages/benefits"));
const CareTimeline = lazy(() => import("@/pages/CareTimeline"));
const Community = lazy(() => import("@/pages/Community"));
const Content = lazy(() => import("@/pages/Content"));
const CourseDetail = lazy(() => import("@/pages/course-detail"));
const Courses = lazy(() => import("@/pages/Courses"));
const CreateCourse = lazy(() => import("@/pages/CreateCourse"));
const CreateTopic = lazy(() => import("@/pages/CreateTopic"));
const EditCourse = lazy(() => import("@/pages/EditCourse"));
const ForgotPassword = lazy(() => import("@/pages/ForgotPassword"));
const HygieneGuide = lazy(() => import("@/pages/HygieneGuide"));
const InstructorProfile = lazy(() => import("@/pages/InstructorProfile"));
const Login = lazy(() => import("@/pages/Login"));
const ManageCourse = lazy(() => import("@/pages/manage-course"));
const ManageSessions = lazy(() => import("@/pages/manage-sessions"));

const MilestonePage = lazy(() => import("@/pages/milestone-page"));
const MyCourses = lazy(() => import("@/pages/MyCourses"));
const DashboardLayout = lazy(() => import("@/pages/dashboard"));
const DashboardHome = lazy(() =>
  import("@/pages/dashboard").then((m) => ({ default: m.DashboardHome })),
);
const DashboardCourses = lazy(() =>
  import("@/pages/dashboard/pages").then((m) => ({ default: m.DashboardCourses })),
);
const DashboardCare = lazy(() =>
  import("@/pages/dashboard/pages").then((m) => ({ default: m.DashboardCare })),
);
const DashboardProfile = lazy(() =>
  import("@/pages/dashboard/pages").then((m) => ({ default: m.DashboardProfile })),
);
const MyCommunity = lazy(() => import("@/pages/MyCommunity"));
const Neurodiversity = lazy(() => import("@/pages/Neurodiversity"));
const NotFound = lazy(() => import("@/pages/NotFound"));
const Onboarding = lazy(() => import("@/pages/Onboarding"));
const PrivacyPolicy = lazy(() => import("@/pages/Privacy"));
const ProfessionalApply = lazy(() => import("@/pages/professional"));
const ConfirmWorkEmail = lazy(() => import("@/pages/professional/ConfirmWorkEmail"));
const QuestionDetail = lazy(() => import("@/pages/question-detail"));
const Register = lazy(() => import("@/pages/Register"));
const ResetPassword = lazy(() => import("@/pages/ResetPassword"));
const Teach = lazy(() => import("@/pages/Teach"));
const SensoryDifferences = lazy(() => import("@/pages/SensoryDifferences"));
const StudentCourseView = lazy(() => import("@/pages/StudentCourseView"));
const Notifications = lazy(() => import("@/pages/Notifications"));
const NotificationSettings = lazy(() => import("@/pages/NotificationSettings"));
const Unsubscribe = lazy(() => import("@/pages/Unsubscribe"));
const Professionals = lazy(() => import("@/pages/Professionals"));
const Verification = lazy(() => import("@/pages/Verification"));
const About = lazy(() => import("@/pages/About"));
const TermsOfService = lazy(() => import("@/pages/TermsOfService"));
const TopicDetail = lazy(() => import("@/pages/TopicDetail"));
const ResourceDetailPage = lazy(() => import("@/pages/resource-detail-page"));

function ProtectedRoute({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  const { pathname, search } = useLocation();
  // wait for the session check before deciding, renders nothing meanwhile
  if (loading) return null;
  if (!user) return <Navigate to="/login" state={{ from: pathname + search }} replace />;
  return children;
}

function AnalyticsTracker() {
  const { pathname, search } = useLocation();
  // typing in a search box doesn't change this, so no page view per letter
  const path = cleanPath(pathname, search);
  useEffect(() => {
    trackPageView(path);
  }, [path]);
  return null;
}

// the reset email lands on / (supabase drops the path). once the client swaps the ?code= for a
// session we catch PASSWORD_RECOVERY and send them to the reset page. ForgotPassword sets the flag
function PasswordRecoveryDetector() {
  const navigate = useNavigate();

  useEffect(() => {
    if (!isRecoveryPending()) return;

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event: string) => {
      // checked again, a normal sign-in clears the flag
      if (event === "PASSWORD_RECOVERY" || (event === "SIGNED_IN" && isRecoveryPending())) {
        clearRecovery();
        subscription.unsubscribe();
        navigate("/auth/reset-password", { replace: true });
      }
    });

    return () => subscription?.unsubscribe();
  }, [navigate]);

  return null;
}

const guard = (el: ReactNode) => <ProtectedRoute>{el}</ProtectedRoute>;
const to = (path: string) => <Navigate to={path} replace />;

// old /instructor/:id and /professional/:id links land on the one profile page
function ProfileRedirect() {
  const { instructorId = "" } = useParams();
  return to(`/profile/${instructorId}`);
}

// keeps ?query so old links still open the right dashboard page
function MoveTo({ path }: { path: string }) {
  const { search } = useLocation();
  return to(`${path}${search}`);
}

export default function App() {
  const { theme } = useTheme();

  return (
    <AuthProvider>
      <Router>
        <AnalyticsTracker />
        <PasswordRecoveryDetector />
        <IdentityIntroModal />
        <ScrollToTop />
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/auth/reset-password" element={<ResetPassword />} />
          <Route path="/auth/callback" element={<AuthCallback />} />
          <Route path="/onboarding" element={guard(<Onboarding />)} />
          <Route path="/role-selection" element={<Navigate to="/" replace />} />

          <Route element={<Layout />}>
            <Route index element={<LandingPage />} />
            <Route path="courses" element={<Courses />} />
            <Route path="courses/:courseId" element={<CourseDetail />} />
            <Route path="content" element={<Content />} />
            <Route path="content/neurodiversity" element={<Neurodiversity />} />
            <Route path="content/sensory-differences" element={<SensoryDifferences />} />
            <Route path="content/hygiene-guide" element={<HygieneGuide />} />
            <Route path="community" element={<Community />} />
            <Route path="community/:slug" element={<TopicDetail />} />
            <Route path="community/:slug/question/:id" element={<QuestionDetail />} />
            <Route path="care" element={<CareTimeline />} />
            <Route path="care/:milestone" element={<MilestonePage />} />
            <Route path="benefits" element={guard(<Benefits />)} />

            <Route path="profile/:instructorId" element={<InstructorProfile />} />
            <Route path="instructor/:instructorId" element={<ProfileRedirect />} />
            <Route path="professional/apply" element={guard(<ProfessionalApply />)} />
            <Route path="professional/:instructorId" element={<ProfileRedirect />} />
            <Route path="claims/confirm" element={<ConfirmWorkEmail />} />
            <Route path="courses/:courseId/edit" element={guard(<EditCourse />)} />
            <Route path="dashboard" element={guard(<DashboardLayout />)}>
              <Route index element={<DashboardHome />} />
              <Route path="courses" element={<DashboardCourses />} />
              <Route path="community" element={<MyCommunity />} />
              <Route path="care" element={<DashboardCare />} />
              <Route path="profile" element={<DashboardProfile />} />
              <Route path="notifications" element={<NotificationSettings />} />
            </Route>
            <Route path="courses/my-courses" element={<MoveTo path="/dashboard" />} />
            <Route path="saved" element={to("/dashboard/care")} />

            <Route path="marketplace" element={to("/courses")} />
            <Route path="privacy-policy" element={<PrivacyPolicy />} />
            <Route path="terms-of-service" element={<TermsOfService />} />
            <Route path="professionals" element={<Professionals />} />
            <Route path="verification" element={<Verification />} />
            <Route path="about" element={<About />} />
            <Route path="unsubscribe" element={<Unsubscribe />} />
            <Route path="neurodiversity" element={to("/content")} />
            <Route path="community/create-topic" element={guard(<CreateTopic />)} />
            <Route path="community/:slug/ask" element={<AskQuestion />} />

            <Route
              path="care/:milestone/:resourceId"
              element={
                <Suspense fallback={null}>
                  <ResourceDetailPage />
                </Suspense>
              }
            />

            <Route path="teach">
              <Route index element={<Teach />} />
              <Route path="dashboard" element={to("/dashboard/courses?as=teach")} />
              <Route path="marketplace" element={guard(<Courses />)} />
              <Route path="my-courses" element={to("/dashboard/courses?as=teach")} />
              <Route path="create-course" element={guard(<CreateCourse />)} />
              <Route path="sessions/:courseId" element={guard(<ManageSessions />)} />
              <Route path="course/:courseId/manage" element={guard(<ManageCourse />)} />
            </Route>

            <Route path="learn">
              <Route path="dashboard" element={to("/dashboard/courses")} />
              <Route path="marketplace" element={guard(<Courses />)} />
              <Route path="my-courses" element={to("/dashboard/courses")} />
              <Route path="course/:courseId/view" element={guard(<StudentCourseView />)} />
              <Route path="onboarding" element={guard(<Onboarding />)} />
            </Route>

            {/* legacy urls, keep them working */}
            <Route path="my-courses" element={guard(<MyCourses />)} />
            <Route path="instructor/dashboard" element={to("/teach/dashboard")} />
            <Route path="instructor/create-course" element={to("/teach/create-course")} />

            <Route path="profile" element={<MoveTo path="/dashboard/profile" />} />
            <Route path="notifications" element={guard(<Notifications />)} />
            <Route path="settings/notifications" element={<MoveTo path="/dashboard/notifications" />} />
            <Route path="*" element={<NotFound />} />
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
            <Route path="claims" element={<AdminClaims />} />
            <Route path="reports" element={<AdminReports />} />
            <Route path="benefits" element={<AdminBenefits />} />
          </Route>
        </Routes>
      </Router>
      <Toaster theme={theme} />
    </AuthProvider>
  );
}
