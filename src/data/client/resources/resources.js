export const ASSETS = {
  masterclassThumb: {
    uri: "https://images.unsplash.com/photo-1552664730-d307ca884978?w=800&q=80",
  },
  attendeeOne: {
    uri: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300&q=80",
  },
  attendeeTwo: {
    uri: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=300&q=80",
  },
  growth: {
    uri: "https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=800&q=80",
  },
  mentorship: {
    uri: "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?w=800&q=80",
  },
  counseling: {
    uri: "https://images.unsplash.com/photo-1573497019940-1c28c88b4f3e?w=800&q=80",
  },
};

export const CATEGORIES = [
  "All",
  "Programs",
  "Events",
  "Books & Materials",
  "Audio & Video",
];

export const PROGRAMS = [
  {
    id: "prog-resilience",
    title: "Mindful Resilience Cohort",
    description:
      "Weekly guided sessions on stress recovery and emotional balance.",
    tag: "Mentorship",
    duration: "6 weeks",
    image: ASSETS.mentorship,
  },
  {
    id: "prog-career",
    title: "Career & Purpose Track",
    description: "Practical coaching for transitions, boundaries, and clarity.",
    tag: "Cohort",
    duration: "4 weeks",
    image: ASSETS.masterclassThumb,
  },
  {
    id: "prog-habits",
    title: "Disciplined Habits Lab",
    description: "Build sustainable routines without burnout.",
    tag: "Workshop",
    duration: "3 weeks",
    image: ASSETS.growth,
  },
];

export const LIBRARY_ITEMS = [
  {
    id: "overcoming-burnout",
    type: "book",
    title: "Overcoming Burnout: A Practical Guide",
    badge: "Book",
    badgeColor: "#2F5D50",
    priceLabel: "Free",
    isFree: true,
    image: ASSETS.growth,
  },
  {
    id: "overcoming-anxiety",
    type: "video",
    title: "The Disciplined Mind (Video Series)",
    badge: "Video",
    badgeColor: "#1E7462",
    priceLabel: "Free",
    isFree: true,
    image: ASSETS.counseling,
  },
  {
    id: "disciplined-mind",
    type: "audio",
    title: "The Disciplined Mind (Audio Series)",
    badge: "Audio",
    badgeColor: "#A9791F",
    priceLabel: "KES 199",
    isFree: false,
    image: ASSETS.mentorship,
  },
];
