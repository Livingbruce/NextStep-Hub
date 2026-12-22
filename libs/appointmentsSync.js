import { AppState } from "react-native";
import { supabase } from "./supabase";
import {
  getMemoryCache,
  readWidgetCache,
  writeWidgetCache,
} from "./widgetCache";

export const APPOINTMENT_SCOPES = {
  TABS: "appointments_tabs",
  LIST: "appointments_list",
  MODAL: "appointments_session_modal",
};

const COMPLETED_STATUSES = new Set(["completed", "attended"]);
const CANCELED_STATUSES = new Set([
  "cancelled_by_client",
  "cancelled_by_counselor",
  "cancelled",
  "not_attended",
  "missed",
  "no_show",
]);

const PAST_GRACE_MS = 5 * 60 * 1000;

const EMPTY_GROUPS = {
  upcoming: [],
  completed: [],
  canceled: [],
};

const listenersByScope = new Map();
const inFlightByKey = new Map();
const realtimeByUser = new Map();

function getListeners(scope) {
  if (!listenersByScope.has(scope)) {
    listenersByScope.set(scope, new Set());
  }
  return listenersByScope.get(scope);
}

function notifyScope(scope, payload) {
  const listeners = getListeners(scope);
  listeners.forEach((fn) => {
    try {
      fn(payload);
    } catch (err) {
      console.error(`[appointmentsSync] listener error for ${scope}:`, err);
    }
  });
}

export function subscribeAppointmentScope(scope, listener) {
  const set = getListeners(scope);
  set.add(listener);
  return () => {
    set.delete(listener);
  };
}

export function normalizeSliceEnvelope(raw, fallbackData = null) {
  if (
    raw &&
    typeof raw === "object" &&
    "hasData" in raw &&
    "data" in raw &&
    "error" in raw
  ) {
    return {
      data: raw.data,
      error: raw.error || null,
    };
  }

  if (raw !== undefined && raw !== null) {
    return {
      data: raw,
      error: null,
    };
  }

  return {
    data: fallbackData,
    error: null,
  };
}

export function getCachedAppointmentSliceSync(
  scope,
  userId,
  fallbackData = null,
) {
  if (!userId) {
    return { data: fallbackData, error: null };
  }
  const mem = getMemoryCache(scope, userId);
  return normalizeSliceEnvelope(mem, fallbackData);
}

export async function readCachedAppointmentSliceAsync(
  scope,
  userId,
  fallbackData = null,
) {
  if (!userId) {
    return { data: fallbackData, error: null };
  }
  const mem = getMemoryCache(scope, userId);
  if (mem !== undefined && mem !== null) {
    return normalizeSliceEnvelope(mem, fallbackData);
  }
  const persisted = await readWidgetCache(scope, userId);
  return normalizeSliceEnvelope(persisted, fallbackData);
}

async function saveSlice(scope, userId, data, error = null) {
  const envelope = {
    hasData: true,
    data,
    error,
    updatedAt: Date.now(),
  };
  await writeWidgetCache(scope, userId, envelope);
  notifyScope(scope, { userId, data, error });
  return { data, error };
}

export async function verifyAppointmentsAuth(preferredUserId = null) {
  try {
    const {
      data: { session },
      error,
    } = await supabase.auth.getSession();

    if (error) {
      return {
        session: null,
        userId: null,
        error: error.message || "Authentication check failed.",
      };
    }

    if (!session?.access_token || !session?.user?.id) {
      return {
        session: null,
        userId: null,
        error: null,
      };
    }

    return {
      session,
      userId: preferredUserId || session.user.id,
      error: null,
    };
  } catch (err) {
    return {
      session: null,
      userId: null,
      error: err?.message || "Unable to verify session.",
    };
  }
}

function detectMissedBy(apt) {
  const status = String(apt?.status || "").toLowerCase();
  const role = String(apt?.action_by_role || "").toLowerCase();
  const reason = String(apt?.action_reason || "").toLowerCase();

  if (status === "cancelled_by_counselor") return "counselor";
  if (status === "cancelled_by_client") return "client";

  if (
    status === "no_show" ||
    status === "missed" ||
    status === "not_attended"
  ) {
    if (role === "counselor" || reason.includes("counselor"))
      return "counselor";
    return "client";
  }

  return null;
}

function roleIsClient(apt) {
  const role = String(apt?.action_by_role || "").toLowerCase();
  const reason = String(apt?.action_reason || "").toLowerCase();
  return (
    role === "client" ||
    reason.includes("client did not pick") ||
    reason.includes("client no-show") ||
    reason.includes("client missed")
  );
}

function classifyAppointment(apt, nowMs = Date.now()) {
  const rawStatus = String(apt?.status || "").toLowerCase();
  const missedBy = detectMissedBy(apt);

  if (COMPLETED_STATUSES.has(rawStatus)) {
    return {
      variant: "completed",
      isMissed: Boolean(missedBy),
      missedBy,
    };
  }

  if (CANCELED_STATUSES.has(rawStatus)) {
    if (missedBy === "counselor") {
      return { variant: "completed", isMissed: true, missedBy: "counselor" };
    }
    return {
      variant: "canceled",
      isMissed: missedBy === "client",
      missedBy: missedBy === "client" ? "client" : null,
    };
  }

  const endMs = apt?.scheduled_end_time
    ? new Date(apt.scheduled_end_time).getTime()
    : NaN;

  if (!Number.isNaN(endMs) && nowMs > endMs + PAST_GRACE_MS) {
    const inferredMissedBy = roleIsClient(apt) ? "client" : "counselor";
    if (inferredMissedBy === "client") {
      return { variant: "canceled", isMissed: true, missedBy: "client" };
    }
    return { variant: "completed", isMissed: true, missedBy: "counselor" };
  }

  return { variant: "upcoming", isMissed: false, missedBy: null };
}

function formatCounselorName(counselor) {
  const first = (counselor?.first_name || "").trim();
  const last = (counselor?.surname || "").trim();
  const joined = [first, last].filter(Boolean).join(" ").trim();
  return joined || "Counselor";
}

function formatInitials(counselor) {
  const f = (counselor?.first_name || "").trim().charAt(0);
  const l = (counselor?.surname || "").trim().charAt(0);
  return `${f}${l}`.toUpperCase() || "C";
}

function formatCardSchedule(startIso) {
  if (!startIso) return "";
  const d = new Date(startIso);
  if (Number.isNaN(d.getTime())) return "";
  const timeStr = d.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
  });
  const dateStr = d.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  return `${dateStr} | ${timeStr}`;
}

function formatFullDateTime(startIso, endIso) {
  if (!startIso) return "";
  const s = new Date(startIso);
  if (Number.isNaN(s.getTime())) return "";
  const dateStr = s.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  const startStr = s.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
  });

  if (!endIso) return `${dateStr} | ${startStr}`;
  const e = new Date(endIso);
  if (Number.isNaN(e.getTime())) return `${dateStr} | ${startStr}`;

  const endStr = e.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
  });
  const mins = Math.max(1, Math.round((e.getTime() - s.getTime()) / 60000));
  return `${dateStr} | ${startStr} - ${endStr} (${mins} mins)`;
}

function formatAmountPaid(apt) {
  if (apt.payment_amount != null && Number(apt.payment_amount) > 0) {
    const curr = apt.currency || "KES";
    const amt = Number(apt.payment_amount).toLocaleString();
    const status = apt.payment_status ? ` (${apt.payment_status})` : "";
    return `${curr} ${amt}${status}`;
  }
  return apt.payment_status ? String(apt.payment_status) : "";
}

export function mapAppointmentRecord(apt, nowMs = Date.now(), liveMap = {}) {
  const { variant, isMissed, missedBy } = classifyAppointment(apt, nowMs);
  const isVideo = apt.session_mode !== "phone";
  const counselorName = formatCounselorName(apt.counselor);
  const isLive = Boolean(liveMap?.[apt.id] ?? apt.call_status === "live");

  const reasons = Array.isArray(apt.reasons)
    ? apt.reasons.filter((r) => r && r !== "Other")
    : [];
  const notes =
    apt.action_reason ||
    apt.session_goals ||
    apt.other_reason ||
    (reasons.length > 0 ? reasons.join(", ") : "");

  const hasReview = Array.isArray(apt.reviews) && apt.reviews.length > 0;

  return {
    id: apt.id,
    raw: apt,
    variant,
    isMissed,
    missedBy,
    counselorName,
    counselorAvatar: apt.counselor?.avatar_url || null,
    counselorRole: apt.counseling_type || "Licensed Counselor",
    initials: formatInitials(apt.counselor),
    mode: isVideo ? "video" : "phone",
    modeLabel: isVideo ? "Video Call" : "Voice Call",
    consultationType: `${isVideo ? "Video Call" : "Voice Call"} • ${apt.counseling_type || "Counseling"}`,
    scheduleLabel: formatCardSchedule(apt.scheduled_start_time),
    fullDateTime: formatFullDateTime(
      apt.scheduled_start_time,
      apt.scheduled_end_time,
    ),
    statusLabel: isMissed
      ? "Missed"
      : variant === "completed"
        ? "Completed"
        : variant === "canceled"
          ? "Canceled"
          : "Upcoming",
    statusDetail: isMissed
      ? missedBy === "counselor"
        ? "Missed (counselor did not call)"
        : "Missed (client did not pick up)"
      : String(apt.status || "").replace(/_/g, " "),
    notes,
    amountPaid: formatAmountPaid(apt),
    canJoin:
      variant === "upcoming" && (isLive || Boolean(apt.scheduled_start_time)),
    hasReview,
    nowMs,
  };
}

function groupAppointments(rows, nowMs = Date.now(), liveMap = {}) {
  const groups = {
    upcoming: [],
    completed: [],
    canceled: [],
  };

  for (const apt of Array.isArray(rows) ? rows : []) {
    const mapped = mapAppointmentRecord(apt, nowMs, liveMap);
    groups[mapped.variant].push(mapped);
  }

  return groups;
}

export async function syncAppointmentsListSlice(userId, liveMap = {}) {
  const previous = await readCachedAppointmentSliceAsync(
    APPOINTMENT_SCOPES.LIST,
    userId,
    EMPTY_GROUPS,
  );

  try {
    const { data, error } = await supabase
      .from("appointments")
      .select(
        `
        id,
        counselor_id,
        counseling_type,
        reasons,
        other_reason,
        session_goals,
        scheduled_start_time,
        scheduled_end_time,
        status,
        payment_status,
        payment_amount,
        currency,
        action_reason,
        action_by_role,
        call_status,
        session_mode,
        counselor:counselor_id (
          first_name,
          surname,
          avatar_url
        ),
        reviews:appointment_reviews (
          id,
          reviewer_id,
          reviewer_role,
          rating,
          feedback_text
        )
      `,
      )
      .eq("client_id", userId)
      .order("scheduled_start_time", { ascending: false });

    if (error) {
      return saveSlice(
        APPOINTMENT_SCOPES.LIST,
        userId,
        previous.data || EMPTY_GROUPS,
        error.message || "Could not load appointments.",
      );
    }

    const grouped = groupAppointments(data || [], Date.now(), liveMap);
    return saveSlice(APPOINTMENT_SCOPES.LIST, userId, grouped, null);
  } catch (err) {
    return saveSlice(
      APPOINTMENT_SCOPES.LIST,
      userId,
      previous.data || EMPTY_GROUPS,
      err?.message || "Network error while loading appointments.",
    );
  }
}

export async function syncAppointmentsTabsSlice(userId, listGroups = null) {
  const fallbackCounts = {
    upcoming: 0,
    completed: 0,
    canceled: 0,
  };
  const previous = await readCachedAppointmentSliceAsync(
    APPOINTMENT_SCOPES.TABS,
    userId,
    fallbackCounts,
  );

  const sourceGroups =
    listGroups ||
    (
      await readCachedAppointmentSliceAsync(
        APPOINTMENT_SCOPES.LIST,
        userId,
        EMPTY_GROUPS,
      )
    ).data ||
    EMPTY_GROUPS;

  const counts = {
    upcoming: Array.isArray(sourceGroups.upcoming)
      ? sourceGroups.upcoming.length
      : 0,
    completed: Array.isArray(sourceGroups.completed)
      ? sourceGroups.completed.length
      : 0,
    canceled: Array.isArray(sourceGroups.canceled)
      ? sourceGroups.canceled.length
      : 0,
  };

  return saveSlice(
    APPOINTMENT_SCOPES.TABS,
    userId,
    counts,
    previous.error || null,
  );
}

export async function syncSelectedSessionSlice(userId, session = null) {
  const previous = await readCachedAppointmentSliceAsync(
    APPOINTMENT_SCOPES.MODAL,
    userId,
    null,
  );
  const nextSession = session !== undefined ? session : previous.data;
  return saveSlice(APPOINTMENT_SCOPES.MODAL, userId, nextSession, null);
}

export async function syncAppointmentsData({
  preferredUserId = null,
  scopes = null,
  liveMap = {},
} = {}) {
  const auth = await verifyAppointmentsAuth(preferredUserId);

  if (!auth.userId) {
    return {
      userId: null,
      authError: auth.error,
      results: {},
    };
  }

  const targetScopes =
    Array.isArray(scopes) && scopes.length > 0
      ? scopes
      : [APPOINTMENT_SCOPES.LIST, APPOINTMENT_SCOPES.TABS];

  const dedupKey = `${auth.userId}:${[...targetScopes].sort().join(",")}`;
  if (inFlightByKey.has(dedupKey)) {
    return inFlightByKey.get(dedupKey);
  }

  const runPromise = (async () => {
    try {
      const results = {};
      let latestGroups = null;

      if (targetScopes.includes(APPOINTMENT_SCOPES.LIST)) {
        const listRes = await syncAppointmentsListSlice(auth.userId, liveMap);
        results[APPOINTMENT_SCOPES.LIST] = listRes;
        latestGroups = listRes.data;
      }

      if (targetScopes.includes(APPOINTMENT_SCOPES.TABS)) {
        results[APPOINTMENT_SCOPES.TABS] = await syncAppointmentsTabsSlice(
          auth.userId,
          latestGroups,
        );
      }

      return {
        userId: auth.userId,
        authError: auth.error,
        results,
      };
    } finally {
      inFlightByKey.delete(dedupKey);
    }
  })();

  inFlightByKey.set(dedupKey, runPromise);
  return runPromise;
}

export function attachAppointmentsLiveSync(userId, onSyncEvent) {
  if (!userId) return () => {};

  const existing = realtimeByUser.get(userId);
  if (existing) {
    existing.refCount += 1;
    if (onSyncEvent) existing.callbacks.add(onSyncEvent);
    return () => {
      existing.refCount -= 1;
      if (onSyncEvent) existing.callbacks.delete(onSyncEvent);
      if (existing.refCount <= 0) {
        existing.cleanup();
        realtimeByUser.delete(userId);
      }
    };
  }

  const callbacks = new Set();
  if (onSyncEvent) callbacks.add(onSyncEvent);

  const trigger = (scopes) => {
    syncAppointmentsData({ preferredUserId: userId, scopes }).then((res) => {
      callbacks.forEach((cb) => {
        try {
          cb(res);
        } catch (err) {
          console.error("[attachAppointmentsLiveSync] callback error:", err);
        }
      });
    });
  };

  const channel = supabase
    .channel(`appointments-live-${userId}`)
    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "appointments",
        filter: `client_id=eq.${userId}`,
      },
      () => trigger([APPOINTMENT_SCOPES.LIST, APPOINTMENT_SCOPES.TABS]),
    )
    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "appointment_reviews",
        filter: `reviewer_id=eq.${userId}`,
      },
      () => trigger([APPOINTMENT_SCOPES.LIST]),
    )
    .subscribe();

  let appState = AppState.currentState;
  const appStateSub = AppState.addEventListener("change", (nextState) => {
    const prevState = appState;
    appState = nextState;
    if (prevState !== "active" && nextState === "active") {
      trigger(null);
    }
  });

  const cleanup = () => {
    appStateSub.remove();
    supabase.removeChannel(channel);
  };

  realtimeByUser.set(userId, { refCount: 1, callbacks, cleanup });

  return () => {
    const entry = realtimeByUser.get(userId);
    if (!entry) return;
    entry.refCount -= 1;
    if (onSyncEvent) entry.callbacks.delete(onSyncEvent);
    if (entry.refCount <= 0) {
      entry.cleanup();
      realtimeByUser.delete(userId);
    }
  };
}
