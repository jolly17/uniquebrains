import { useAuth } from "@/context/AuthContext";
import InstructorDashboard from "./InstructorDashboard";
import MyCourses from "./MyCourses";

// same url for both portals, the active one decides which dashboard shows
export default function MyCoursesUnified() {
  const { activePortal } = useAuth();
  return activePortal === "teach" ? <InstructorDashboard /> : <MyCourses />;
}
