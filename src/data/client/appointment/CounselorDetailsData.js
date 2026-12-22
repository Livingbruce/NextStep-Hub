import { supabase } from "../../../../libs/supabase";

export function getCounselorInitials(counselor) {
  const first = (counselor?.first_name || "").trim();
  const last = (counselor?.surname || "").trim();
  const f = first ? first[0].toUpperCase() : "";
  const l = last ? last[0].toUpperCase() : "";
  return `${f}${l}` || "C";
}

export function formatGender(gender) {
  if (!gender) return null;
  const cleaned = String(gender).trim();
  if (!cleaned) return null;
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
}

export async function fetchCounselorsForBooking() {
  const { data, error } = await supabase
    .from("profiles")
    .select(
      "id, first_name, middle_name, surname, email, gender, specializations, about, years_of_experience, avatar_url, absent_days",
    )
    .eq("role", "Counselor")
    .eq("approved", true)
    .eq("suspended", false);

  if (error) throw error;
  return data || [];
}

export async function fetchCounselorReviews(counselorId) {
  if (!counselorId) {
    return {
      reviews: [],
      averageRating: null,
      totalReviews: 0,
      totalSessions: 0,
    };
  }

  const { data: apptRows, error: apptErr } = await supabase
    .from("appointments")
    .select("id, status")
    .eq("counselor_id", counselorId);

  if (apptErr) {
    console.warn(
      "[Counselor Reviews] appointments query error:",
      apptErr.message,
    );
  }

  const allApptIds = (apptRows || []).map((a) => a.id);
  const completedCount = (apptRows || []).filter(
    (a) => a.status === "completed",
  ).length;

  if (!allApptIds.length) {
    return {
      reviews: [],
      averageRating: null,
      totalReviews: 0,
      totalSessions: completedCount,
    };
  }

  // Optional RPC if you create one (recommended for client RLS)
  const rpc = await supabase.rpc("get_counselor_public_reviews", {
    p_counselor_id: counselorId,
  });

  let reviewRows = [];
  if (!rpc.error && Array.isArray(rpc.data)) {
    reviewRows = rpc.data;
  } else {
    const { data, error } = await supabase
      .from("appointment_reviews")
      .select(
        "id, rating, feedback_text, reviewer_role, reviewer_id, created_at",
      )
      .in("appointment_id", allApptIds)
      .eq("reviewer_role", "client")
      .not("rating", "is", null)
      .order("created_at", { ascending: false })
      .limit(20);

    if (error) {
      console.warn("[Counselor Reviews] reviews query error:", error.message);
      return {
        reviews: [],
        averageRating: null,
        totalReviews: 0,
        totalSessions: completedCount,
      };
    }
    reviewRows = data || [];
  }

  const reviewerIds = [
    ...new Set(reviewRows.map((r) => r.reviewer_id).filter(Boolean)),
  ];
  let reviewerMap = {};

  if (reviewerIds.length) {
    const { data: profiles } = await supabase
      .from("profiles")
      .select("id, first_name, surname")
      .in("id", reviewerIds);

    reviewerMap = Object.fromEntries(
      (profiles || []).map((p) => [
        p.id,
        [p.first_name, p.surname?.[0] ? `${p.surname[0]}.` : ""]
          .filter(Boolean)
          .join(" ") || "Client",
      ]),
    );
  }

  const reviews = reviewRows.map((r) => ({
    id: r.id,
    rating: r.rating != null ? Number(r.rating) : null,
    feedbackText: r.feedback_text || "",
    reviewerName:
      r.reviewer_name || reviewerMap[r.reviewer_id] || "Verified Client",
    createdAt: r.created_at,
  }));

  const rated = reviews.filter(
    (r) => typeof r.rating === "number" && !Number.isNaN(r.rating),
  );
  const averageRating = rated.length
    ? Number(
        (rated.reduce((sum, r) => sum + r.rating, 0) / rated.length).toFixed(1),
      )
    : null;

  return {
    reviews,
    averageRating,
    totalReviews: rated.length,
    totalSessions: completedCount,
  };
}
