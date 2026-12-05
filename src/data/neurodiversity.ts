import type { Topic } from "@/components/article";

export type Domain = "sensory" | "multitasking" | "communication" | "social";

type Side = { characteristics: string[]; strengths: string[] };

export const DOMAINS: Topic<Domain>[] = [
  { value: "sensory", label: "Sensory Processing", icon: "Sparkle" },
  { value: "multitasking", label: "Multitasking", icon: "Target" },
  { value: "communication", label: "Communication", icon: "ChatCircle" },
  { value: "social", label: "Social Processing", icon: "UsersThree" },
];

export const DOMAIN_DATA: Record<Domain, { neurotypical: Side; neurodivergent: Side }> = {
  sensory: {
    neurotypical: {
      characteristics: [
        "Automatic filtering of background stimuli and noise",
        "Moderate, consistent sensitivity to sensory input",
        "Stable sensory thresholds across environments",
        "Gradual adaptation to new sensory environments",
        "Balanced response to multiple simultaneous stimuli",
      ],
      strengths: [
        "Environmental Flexibility",
        "Sensory Consistency",
        "Quick Adaptation",
        "Multi-sensory Integration",
      ],
    },
    neurodivergent: {
      characteristics: [
        "Heightened awareness of environmental details and patterns",
        "Variable sensitivity - can be hyper-sensitive or hypo-sensitive",
        "Rich, detailed sensory experiences with deep processing",
        "Enhanced ability to notice subtle changes in environment",
        "Unique sensory preferences and self-regulation needs",
      ],
      strengths: [
        "Detail Recognition",
        "Pattern Detection",
        "Sensory Expertise",
        "Quality Discernment",
      ],
    },
  },
  multitasking: {
    neurotypical: {
      characteristics: [
        "Sequential task processing with smooth transitions",
        "Linear planning and step-by-step prioritization",
        "Consistent attention distribution across tasks",
        "Comfortable switching between multiple tasks",
        "Standard time perception and deadline awareness",
      ],
      strengths: [
        "Task Flexibility",
        "Time Management",
        "Organized Planning",
        "Steady Progress",
        "Deadline Adherence",
      ],
    },
    neurodivergent: {
      characteristics: [
        "Non-linear, parallel thought processing across multiple ideas",
        "Interest-based attention with intense focus on engaging tasks",
        "Deep focus capabilities (hyperfocus) on compelling subjects",
        "Creative, innovative problem-solving approaches",
        "Ability to see connections and patterns others might miss",
      ],
      strengths: [
        "Hyperfocus Ability",
        "Creative Innovation",
        "Deep Expertise",
        "Pattern Recognition",
        "Out-of-box Thinking",
      ],
    },
  },
  communication: {
    neurotypical: {
      characteristics: [
        "Implicit social cue interpretation without conscious effort",
        "Comfortable with indirect communication patterns",
        "Automatic reading of nonverbal signals and body language",
        "Context-dependent language use and interpretation",
        "Intuitive understanding of conversational subtext",
      ],
      strengths: [
        "Social Fluency",
        "Implicit Understanding",
        "Conversational Ease",
        "Nonverbal Reading",
        "Context Adaptation",
      ],
    },
    neurodivergent: {
      characteristics: [
        "Literal, precise language processing and interpretation",
        "Direct, explicit communication preference - values clarity",
        "Rich, detailed internal monologue and thought processes",
        "Unique, authentic expression styles without social masking",
        "Honest, straightforward communication approach",
      ],
      strengths: [
        "Clarity & Precision",
        "Authentic Expression",
        "Written Communication",
        "Logical Analysis",
        "Honesty & Directness",
      ],
    },
  },
  social: {
    neurotypical: {
      characteristics: [
        "Intuitive navigation of unspoken social rules",
        "Automatic reading of group dynamics and hierarchies",
        "Comfortable in varied social settings and group sizes",
        "Implicit understanding of social expectations",
        "Natural small talk and casual conversation",
      ],
      strengths: [
        "Social Intuition",
        "Group Navigation",
        "Networking Ease",
        "Casual Interaction",
        "Social Flexibility",
      ],
    },
    neurodivergent: {
      characteristics: [
        "Analytical approach to learning social patterns and contexts",
        "Authentic, genuine self-expression in relationships",
        "Deep, focused interests and specialized expertise",
        "Preference for meaningful one-on-one connections",
        "Loyalty and depth in close relationships",
      ],
      strengths: [
        "Deep Connections",
        "Authentic Relationships",
        "Specialized Knowledge",
        "Independent Thinking",
        "Loyalty & Dedication",
      ],
    },
  },
};
