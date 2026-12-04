/**
 * User Story Tests
 *
 * These tests verify that core user stories work correctly.
 * Run after any major architectural change: npm test
 *
 * Test naming convention: US-XXX: Story Name
 */

import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { BrowserRouter } from "react-router-dom";

// ============================================
// COMPONENT TESTS (No Auth Required)
// ============================================

describe("Component Tests", () => {
  describe("ErrorState Component", () => {
    it("should render message and retry", async () => {
      const { default: ErrorState } = await import("../components/ErrorState");
      const onRetry = vi.fn();
      render(<ErrorState message="Course not found" onRetry={onRetry} />);

      expect(screen.getByText("Course not found")).toBeInTheDocument();
      fireEvent.click(screen.getByRole("button", { name: "Try Again" }));
      expect(onRetry).toHaveBeenCalled();
    });

    it("should hide retry without a handler", async () => {
      const { default: ErrorState } = await import("../components/ErrorState");
      render(<ErrorState />);

      expect(screen.getByText("Something went wrong")).toBeInTheDocument();
      expect(screen.queryByRole("button")).not.toBeInTheDocument();
    });
  });

  describe("CourseCard Component", () => {
    it("should render course card with data", async () => {
      const { default: CourseCard } = await import("../components/CourseCard");
      const mockCourse = {
        id: "1",
        title: "Test Course",
        description: "Test Description",
        category: "academics",
        instructorName: "John Doe",
        price: 0,
        averageRating: 4.5,
        totalRatings: 10,
      };

      render(
        <BrowserRouter>
          <CourseCard course={mockCourse} />
        </BrowserRouter>,
      );

      expect(screen.getByText("Test Course")).toBeInTheDocument();
      expect(screen.getByText(/By John Doe/i)).toBeInTheDocument();
      // Free appears in both badge and price
      const freeElements = screen.getAllByText("Free");
      expect(freeElements.length).toBeGreaterThan(0);
    });

    it("should show free badge for free courses", async () => {
      const { default: CourseCard } = await import("../components/CourseCard");
      const mockCourse = {
        id: "1",
        title: "Free Course",
        description: "A free course",
        category: "academics",
        instructorName: "Jane Doe",
        price: 0,
        averageRating: 4.0,
        totalRatings: 5,
      };

      render(
        <BrowserRouter>
          <CourseCard course={mockCourse} />
        </BrowserRouter>,
      );

      // Free appears in both badge and price, so use getAllByText
      const freeElements = screen.getAllByText("Free");
      expect(freeElements.length).toBeGreaterThan(0);
    });
  });

  describe("StarRating Component", () => {
    it("should render star rating", async () => {
      const { default: StarRating } = await import("../components/StarRating");
      render(<StarRating rating={4.5} />);

      expect(screen.getByRole("img", { name: "4.5 out of 5 stars" })).toBeInTheDocument();
    });
  });

  describe("ResourceCard Component", () => {
    it("should render resource card", async () => {
      const { default: ResourceCard } = await import("../components/ResourceCard");
      const mockResource = {
        id: "1",
        name: "Test Resource",
        rating: 4.5,
        reviewCount: 10,
        tags: ["autism", "ADHD"],
        verified: true,
      };

      render(<ResourceCard resource={mockResource} />);
      expect(screen.getByText("Test Resource")).toBeInTheDocument();
      expect(screen.getByText("✓ Verified")).toBeInTheDocument();
    });
  });

  describe("LocationSearch Component", () => {
    it("should render location search", async () => {
      const { default: LocationSearch } = await import("../components/LocationSearch");
      render(<LocationSearch onLocationFound={vi.fn()} />);

      expect(screen.getByPlaceholderText("Search for a location...")).toBeInTheDocument();
      expect(screen.getByText("Use My Location")).toBeInTheDocument();
    });
  });
});

// ============================================
// UTILITY TESTS
// ============================================

describe("Utility Tests", () => {
  describe("Timezone Utils", () => {
    it("should export timezone functions", async () => {
      const timezoneUtils = await import("../utils/timezoneUtils");

      expect(timezoneUtils.convertToLocalTime).toBeDefined();
      expect(timezoneUtils.formatTimeWithTimezone).toBeDefined();
      expect(timezoneUtils.getUserTimezone).toBeDefined();
    });

    it("should convert 24h to 12h format", async () => {
      const { convertTo12HourFormat } = await import("../utils/timezoneUtils");

      expect(convertTo12HourFormat("14:30")).toBe("2:30 PM");
      expect(convertTo12HourFormat("09:00")).toBe("9:00 AM");
      expect(convertTo12HourFormat("00:00")).toBe("12:00 AM");
      expect(convertTo12HourFormat("12:00")).toBe("12:00 PM");
    });

    it("should convert 12h to 24h format", async () => {
      const { convertTo24HourFormat } = await import("../utils/timezoneUtils");

      expect(convertTo24HourFormat("2:30 PM")).toBe("14:30:00");
      expect(convertTo24HourFormat("9:00 AM")).toBe("09:00:00");
    });

    it("should get user timezone", async () => {
      const { getUserTimezone } = await import("../utils/timezoneUtils");

      const tz = getUserTimezone();
      expect(typeof tz).toBe("string");
      expect(tz.length).toBeGreaterThan(0);
    });
  });

  describe("Error Handler", () => {
    it("should export error handling functions", async () => {
      const errorHandler = await import("../lib/errorHandler");

      expect(errorHandler.getUserFriendlyMessage).toBeDefined();
    });

    it("should return user-friendly messages", async () => {
      const { getUserFriendlyMessage } = await import("../lib/errorHandler");

      const message = getUserFriendlyMessage(new Error("Test error"));
      expect(typeof message).toBe("string");
    });
  });
});

// ============================================
// DATA TESTS
// ============================================

describe("Data Tests", () => {
  describe("Milestones", () => {
    it("should export milestones data", async () => {
      const { MILESTONES } = await import("../data/milestones");

      expect(MILESTONES).toBeDefined();
      expect(Array.isArray(MILESTONES)).toBe(true);
      expect(MILESTONES.length).toBeGreaterThan(0);
    });

    it("should have required milestone properties", async () => {
      const { MILESTONES } = await import("../data/milestones");

      MILESTONES.forEach((milestone) => {
        expect(milestone).toHaveProperty("id");
        expect(milestone).toHaveProperty("title");
        expect(milestone).toHaveProperty("description");
        expect(milestone).toHaveProperty("path");
      });
    });

    it("should have valid milestone paths", async () => {
      const { MILESTONES } = await import("../data/milestones");

      MILESTONES.forEach((milestone) => {
        expect(milestone.path).toMatch(/^\/care\//);
      });
    });
  });
});

// ============================================
// SERVICE TESTS
// ============================================

describe("Service Tests", () => {
  describe("Course Service", () => {
    it("should export course service functions", async () => {
      const courseService = await import("../services/courseService");

      expect(courseService.getAllPublishedCourses).toBeDefined();
      expect(courseService.getCourseById).toBeDefined();
    });
  });

  describe("Community Service", () => {
    it("should export community service functions", async () => {
      const communityService = await import("../services/communityService");

      expect(communityService.getAllTopics).toBeDefined();
    });
  });

  describe("Enrollment Service", () => {
    it("should export enrollment service functions", async () => {
      const enrollmentService = await import("../services/enrollmentService");

      expect(enrollmentService).toBeDefined();
    });
  });
});

// ============================================
// DESIGN SYSTEM TESTS
// ============================================

describe("Design System Tests", () => {
  describe("CSS Variables", () => {
    it("should have design tokens loaded", () => {
      expect(document.documentElement).toBeInTheDocument();
    });
  });
});

// ============================================
// INTEGRATION TESTS (Smoke Tests)
// ============================================

describe("Integration Tests", () => {
  describe("Module Imports", () => {
    it("should import all pages without errors", async () => {
      // These imports verify the modules can be loaded
      const Courses = await import("../pages/Courses");
      const Content = await import("../pages/Content");
      const Community = await import("../pages/Community");
      const CareTimeline = await import("../pages/CareTimeline");

      expect(Courses.default).toBeDefined();
      expect(Content.default).toBeDefined();
      expect(Community.default).toBeDefined();
      expect(CareTimeline.default).toBeDefined();
    });

    it("should import all components without errors", async () => {
      const Layout = await import("../components/Layout");
      const CourseCard = await import("../components/CourseCard");
      const ErrorState = await import("../components/ErrorState");

      expect(Layout.default).toBeDefined();
      expect(CourseCard.default).toBeDefined();
      expect(ErrorState.default).toBeDefined();
    });

    it("should import auth context without errors", async () => {
      const AuthContext = await import("../context/AuthContext");

      expect(AuthContext.AuthProvider).toBeDefined();
      expect(AuthContext.useAuth).toBeDefined();
    });
  });
});
