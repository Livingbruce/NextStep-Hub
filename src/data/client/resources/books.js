import { ASSETS } from "./resources";

export const BOOKS_CATALOG = {
  "overcoming-burnout": {
    id: "overcoming-burnout",
    title: "Overcoming Burnout",
    subtitle: "A Counselor's Guide to Sustainable Work & Life",
    rating: "4.9",
    reviewsCount: "(1.2k reviews)",
    pages: "240\nPages",
    topic: "Mental Health\n• Coping",
    author: "Counselor Sarah Wangari",
    authorAvatar: ASSETS.attendeeOne,
    cover: ASSETS.counseling,
    summaryHeading: "A Guide to Stress, Recovery & Renewal",
    summary:
      "A practical, evidence-based roadmap to recognizing, managing, and healing from workplace stress and emotional exhaustion. Written by a leading counselor with 7+ years of clinical experience, featuring actionable exercises, mental health frameworks, and real client stories...",
    summaryExpanded:
      " Includes weekly boundary checklists, nervous-system reset drills, and guided reflection prompts designed for students, caregivers, and professionals.",
    price: 1200,
    originalPrice: 1600,
    discountLabel: "Save 25%",
    isFree: false,
    chaptersInfo: "Contains 12 Chapters • Includes 6 Practical Exercises",
    aboutDetails:
      "Digital eBook edition formatted for mobile and tablet reading, with bookmarking and highlight support.",
  },
  "mindset-for-growth": {
    id: "mindset-for-growth",
    title: "Mindset for Growth",
    subtitle: "Practical Habits for Long-Term Resilience",
    rating: "4.8",
    reviewsCount: "(640 reviews)",
    pages: "196\nPages",
    topic: "Personal Growth\n• Habits",
    author: "Counselor Sarah Wangari",
    authorAvatar: ASSETS.attendeeTwo,
    cover: ASSETS.mentorship,
    summaryHeading: "A Guide to Focus, Clarity & Momentum",
    summary:
      "Build durable study, work, and emotional habits without burning out. Covers cognitive reframing, goal pacing, and recovery routines tailored for everyday life...",
    summaryExpanded:
      " Includes self-audit worksheets and 30-day micro-habit trackers.",
    price: 800,
    originalPrice: 1000,
    discountLabel: "Save 20%",
    isFree: false,
    chaptersInfo: "Contains 10 Chapters • Includes 5 Practical Exercises",
    aboutDetails:
      "Instant access upon checkout with full offline reading support.",
  },
  "wellness-guide": {
    id: "wellness-guide",
    title: "Wellness Guide",
    subtitle: "Daily Check-Ins for Emotional Balance",
    rating: "4.7",
    reviewsCount: "(410 reviews)",
    pages: "160\nPages",
    topic: "Self-Care\n• Balance",
    author: "Counselor Sarah Wangari",
    authorAvatar: ASSETS.attendeeOne,
    cover: ASSETS.growth,
    summaryHeading: "A Companion for Calm & Consistency",
    summary:
      "Short, structured readings and grounding routines to help you reset during heavy academic or work weeks...",
    summaryExpanded:
      " Includes printable/exportable daily reflection templates.",
    price: 950,
    originalPrice: null,
    discountLabel: null,
    isFree: false,
    chaptersInfo: "Contains 8 Chapters • Includes 4 Practical Exercises",
    aboutDetails: "Instant access after purchase.",
  },
};

export function resolveBookFromParams(params = {}) {
  const id = typeof params.id === "string" ? params.id : "overcoming-burnout";
  if (BOOKS_CATALOG[id]) return BOOKS_CATALOG[id];

  const isFreeParam = params.isFree === "true" || Number(params.price) === 0;
  const numericPrice = Number(params.price ?? 1200);

  return {
    ...BOOKS_CATALOG["overcoming-burnout"],
    id,
    title:
      typeof params.title === "string" ? params.title : "Overcoming Burnout",
    price: isFreeParam ? 0 : numericPrice,
    originalPrice: isFreeParam ? null : 1600,
    discountLabel: isFreeParam ? null : "Save 25%",
    isFree: isFreeParam,
    cover: ASSETS.counseling,
  };
}
