import books from "@iconify-icons/fluent-emoji-flat/books";
import briefcase from "@iconify-icons/fluent-emoji-flat/briefcase";
import graduationCap from "@iconify-icons/fluent-emoji-flat/graduation-cap";
import handshake from "@iconify-icons/fluent-emoji-flat/handshake";
import houseWithGarden from "@iconify-icons/fluent-emoji-flat/house-with-garden";
import magnifyingGlassTiltedLeft from "@iconify-icons/fluent-emoji-flat/magnifying-glass-tilted-left";
import puzzlePiece from "@iconify-icons/fluent-emoji-flat/puzzle-piece";

// care roadmap milestones, add new ones with the next order number
export const MILESTONES = [
  {
    id: "diagnosis",
    noun: "diagnosis",
    title: "Diagnosis",
    description:
      "Find diagnostic centers, specialists, and assessment services for neurodiversity evaluation.",
    icon: magnifyingGlassTiltedLeft,
    path: "/care/diagnosis",
    order: 1,
  },
  {
    id: "therapies",
    noun: "therapy",
    title: "Therapies",
    description:
      "Discover therapy options including occupational, speech, behavioral, and specialized interventions.",
    icon: puzzlePiece,
    path: "/care/therapies",
    order: 2,
  },
  {
    id: "education",
    noun: "education",
    title: "Education",
    description:
      "Find schools, special education programs, and educational resources from early intervention through college.",
    icon: books,
    path: "/care/education",
    order: 3,
  },
  {
    id: "trainings",
    noun: "training",
    title: "Trainings",
    description:
      "Access vocational training, skill development programs, and certification courses.",
    icon: graduationCap,
    path: "/care/trainings",
    order: 4,
  },
  {
    id: "ngo-advocacy",
    noun: "NGO and advocacy",
    title: "NGO/advocacy",
    description:
      "Connect with NGOs, advocacy groups, and support organizations working for neurodivergent rights.",
    icon: handshake,
    path: "/care/ngo-advocacy",
    order: 5,
  },
  {
    id: "care-home",
    noun: "care home",
    title: "Care home",
    description:
      "Find residential care facilities, group homes, and supported living arrangements for neurodivergent individuals.",
    icon: houseWithGarden,
    path: "/care/care-home",
    order: 6,
  },
  {
    id: "jobs-livelihood",
    noun: "jobs and livelihood",
    title: "Jobs/livelihood",
    description:
      "Connect with employers, job placement services, and career support for neurodivergent individuals.",
    icon: briefcase,
    path: "/care/jobs-livelihood",
    order: 7,
  },
];

export const getValidMilestoneIds = () => MILESTONES.map((m) => m.id);
