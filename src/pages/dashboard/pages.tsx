import { Link } from "react-router-dom";

import { PageHeader, PageTitle } from "@/components/page";

import { useMyCareListings } from "@/apis/professional";
import { useAuth } from "@/context/AuthContext";
import DashboardProfileCard from "@/pages/DashboardProfileCard";
import InstructorDashboard from "@/pages/InstructorDashboard";
import MyCourses from "@/pages/MyCourses";
import NotificationSettings from "@/pages/NotificationSettings";
import SavedItems from "@/pages/SavedItems";
import StudentProfile from "@/pages/student-profile";
import { CareReviewsGiven, CareReviewsReceived, CourseReviewsGiven, Extra, TwoParts } from "./parts";

export function DashboardCourses() {
  const { user } = useAuth();
  return (
    <TwoParts
      first={{
        label: "As a learner",
        content: (
          <>
            <MyCourses />
            <Extra>
              <SavedItems only="courses" />
              <CourseReviewsGiven />
            </Extra>
          </>
        ),
      }}
      second={{
        key: "teach",
        label: "As a teacher",
        content: (
          <>
            <InstructorDashboard part="courses" />
            <Extra>
              <p className="text-base text-muted-foreground">
                Waitlists, students and payments are under <strong>Manage course</strong> on each
                course. Ratings and reviews of your courses are on{" "}
                <Link to={`/profile/${user?.id}`} className="font-bold underline underline-offset-4">
                  your profile
                </Link>
                , where you can reply to them.
              </p>
            </Extra>
          </>
        ),
      }}
    />
  );
}

export function DashboardCare() {
  const { user } = useAuth();
  const { data: listings = [] } = useMyCareListings(user?.id);
  return (
    <TwoParts
      first={{
        label: "Looking for care",
        content: (
          <Extra>
            <div className="pt-8 md:pt-12">
              <PageHeader>
                <PageTitle>Care you're looking at</PageTitle>
              </PageHeader>
              <SavedItems only="care" />
              <CareReviewsGiven />
            </div>
          </Extra>
        ),
      }}
      second={{
        key: "provide",
        label: "As a professional",
        content: (
          <>
            <InstructorDashboard part="care" />
            <Extra>
              <CareReviewsReceived resourceIds={listings.map((l) => l.id)} />
            </Extra>
          </>
        ),
      }}
    />
  );
}

export function DashboardProfile() {
  return (
    <>
      <div className="px-4 pt-6 sm:px-6 md:px-12 md:pt-8">
        <DashboardProfileCard />
      </div>
      <StudentProfile />
      <div className="px-4 pb-8 sm:px-6 md:px-12">
        <p className="m-0 text-base text-muted-foreground">
          Delete account is under the <strong>Account</strong> tab above.
        </p>
      </div>
    </>
  );
}

export function DashboardNotifications() {
  return <NotificationSettings />;
}
