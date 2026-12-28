import { Image } from "expo-image";
import { AppState } from "react-native";
import { isOffline, isOnWiFi } from "./network";
import { supabase } from "./supabase";
import {
  clearAllWidgetCaches,
  getMemoryCache,
  readWidgetCache,
  writeWidgetCache,
} from "./widgetCache";

export const DASHBOARD_SCOPES = {
  PROFILE: "profile_icon",
  SESSION: "session_card",
  PROGRAMS: "event_card",
  ACTIVE_CALL: "active_call",
};

const ACTIVE_SESSION_STATUSES = [
  "pending_payment",
  "scheduled",
  "rescheduled",
  "rescheduled_requested",
];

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
      console.error(`[dashboardSync] listener error for ${scope}:`, err);
    }
  });
}

export function subscribeDashboardScope(scope, listener) {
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

export function getCachedSliceSync(scope, userId, fallbackData = null) {
  if (!userId) {
    return { data: fallbackData, error: null };
  }
  const mem = getMemoryCache(scope, userId);
  return normalizeSliceEnvelope(mem, fallbackData);
}

export async function readCachedSliceAsync(scope, userId, fallbackData = null) {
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

  notifyScope(scope, {
    userId,
    data,
    error,
  });

  return { data, error };
}

async function prefetchDiskImagesOnWiFi(urls) {
  if (!(await isOnWiFi())) return;
  const unique = [...new Set((urls || []).filter(Boolean))].slice(0, 3);
  if (unique.length === 0) return;
  Image.prefetch(unique, "disk").catch(() => {});
}

function isSessionEnded(sessionData, nowMs = Date.now()) {
  if (!sessionData) return true;
  const endIso = sessionData.endTime;
  if (endIso) {
    const endMs = new Date(endIso).getTime();
    if (!Number.isNaN(endMs) && nowMs > endMs) return true;
  } else if (sessionData.startTime) {
    const startMs = new Date(sessionData.startTime).getTime();
    if (!Number.isNaN(startMs) && nowMs > startMs + 2 * 60 * 60 * 1000) {
      return true;
    }
  }
  return false;
}

function filterActivePrograms(programs, nowMs = Date.now()) {
  if (!Array.isArray(programs)) return [];
  return programs.filter((p) => {
    if (!p?.ends_at) return true;
    const endMs = new Date(p.ends_at).getTime();
    return Number.isNaN(endMs) || endMs >= nowMs;
  });
}

// -----------------------------------------------------
// PROFILE HELPERS
// -----------------------------------------------------

function formatFirstAndLastName(profile, fallbackName = "Client") {
  const first = (profile?.first_name || "").trim();
  const last = (profile?.surname || "").trim();

  if (first && last) return `${first} ${last}`;

  const raw = (
    first ||
    last ||
    profile?.full_name ||
    fallbackName ||
    ""
  ).trim();
  const parts = raw.split(/\s+/).filter(Boolean);

  if (parts.length >= 2) return `${parts[0]} ${parts[parts.length - 1]}`;
  return parts[0] || "Client";
}

function getFirstAndLastInitials(displayName) {
  const parts = (displayName || "").trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2)
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  if (parts.length === 1) return parts[0][0].toUpperCase();
  return "C";
}

function formatSessionDate(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

function formatSessionTime(startIso, endIso) {
  const s = startIso ? new Date(startIso) : null;
  const e = endIso ? new Date(endIso) : null;
  const opts = { hour: "numeric", minute: "2-digit", hour12: true };
  const startStr =
    s && !Number.isNaN(s.getTime()) ? s.toLocaleTimeString("en-US", opts) : "";
  const endStr =
    e && !Number.isNaN(e.getTime()) ? e.toLocaleTimeString("en-US", opts) : "";
  if (startStr && endStr) return `${startStr} - ${endStr}`;
  return startStr;
}

function formatTimeRange(startIso, endIso) {
  const s = startIso ? new Date(startIso) : null;
  const e = endIso ? new Date(endIso) : null;
  const opts = { hour: "numeric", minute: "2-digit", hour12: true };
  const startStr =
    s && !Number.isNaN(s.getTime()) ? s.toLocaleTimeString("en-US", opts) : "";
  const endStr =
    e && !Number.isNaN(e.getTime()) ? e.toLocaleTimeString("en-US", opts) : "";
  if (startStr && endStr) return `${startStr} – ${endStr}`;
  return startStr || "Live now";
}

function formatReason(apt) {
  const list = Array.isArray(apt?.reasons)
    ? apt.reasons.filter((r) => r && r !== "Other")
    : [];
  if (apt?.other_reason?.trim()) list.push(apt.other_reason.trim());
  if (list.length > 0) return list.join(", ");
  if (apt?.session_goals?.trim()) return apt.session_goals.trim();
  return "1-on-1 Guidance & Counseling";
}

// -----------------------------------------------------
// COUNSELOR HELPERS
// -----------------------------------------------------

function getCounselorFirstName(profile) {
  const rawFirst = (profile?.first_name || "").trim();
  if (rawFirst) {
    const cleaned = rawFirst.replace(
      /^(dr\.?|mr\.?|mrs\.?|ms\.?|prof\.?)\s+/i,
      "",
    );
    return cleaned.split(/\s+/)[0] || rawFirst;
  }
  const rawFull = (profile?.full_name || "")
    .replace(/^(dr\.?|mr\.?|mrs\.?|ms\.?|prof\.?)\s+/i, "")
    .trim();
  return rawFull.split(/\s+/)[0] || "Counselor";
}

function getCounselorInitials(profile) {
  const first = (profile?.first_name || "")
    .replace(/^(dr\.?|mr\.?|mrs\.?|ms\.?|prof\.?)\s+/i, "")
    .trim();
  const last = (profile?.surname || "").trim();
  if (first && last) return `${first[0]}${last[0]}`.toUpperCase();

  const parts = (profile?.full_name || "")
    .replace(/^(dr\.?|mr\.?|mrs\.?|ms\.?|prof\.?)\s+/i, "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length >= 2)
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  if (parts.length === 1) return parts[0][0].toUpperCase();
  return "C";
}

function formatHostName(profile) {
  if (!profile) return "Counselor";
  if (profile.full_name?.trim()) return profile.full_name.trim();
  const joined = [profile.first_name, profile.surname]
    .filter(Boolean)
    .join(" ")
    .trim();
  return joined || "Counselor";
}

function isAppointmentOngoing(apt, nowMs) {
  if (!apt) return false;
  if (!["scheduled", "rescheduled"].includes(String(apt.status || "")))
    return false;

  const startMs = apt.scheduled_start_time
    ? new Date(apt.scheduled_start_time).getTime()
    : NaN;
  if (Number.isNaN(startMs) || nowMs < startMs) return false;

  if (apt.scheduled_end_time) {
    const endMs = new Date(apt.scheduled_end_time).getTime();
    if (!Number.isNaN(endMs) && nowMs > endMs) return false;
  }
  return true;
}

// -----------------------------------------------------
// AUTHENTICATION
// -----------------------------------------------------

export async function verifyDashboardAuth(preferredUserId = null) {
  try {
    const offline = await isOffline();
    if (offline && preferredUserId) {
      return {
        session: null,
        userId: preferredUserId,
        error: null,
      };
    }

    const {
      data: { session },
      error,
    } = await supabase.auth.getSession();

    if (error) {
      if (preferredUserId) {
        return { session: null, userId: preferredUserId, error: null };
      }
      return {
        session: null,
        userId: null,
        error: error.message || "Authentication check failed.",
      };
    }

    if (!session?.access_token || !session?.user?.id) {
      if (preferredUserId) {
        return { session: null, userId: preferredUserId, error: null };
      }
      return { session: null, userId: null, error: null };
    }

    return {
      session,
      userId: preferredUserId || session.user.id,
      error: null,
    };
  } catch (err) {
    if (preferredUserId) {
      return { session: null, userId: preferredUserId, error: null };
    }
    return {
      session: null,
      userId: null,
      error: err?.message || "Unable to verify session.",
    };
  }
}

// -----------------------------------------------------
// PROFILE SYNC
// -----------------------------------------------------

export async function syncProfileSlice(userId, fallbackName = "Client") {
  const defaultName = formatFirstAndLastName(null, fallbackName);
  const defaultData = {
    displayName: defaultName,
    initials: getFirstAndLastInitials(defaultName),
    avatarUrl: null,
  };

  const previous = await readCachedSliceAsync(
    DASHBOARD_SCOPES.PROFILE,
    userId,
    defaultData,
  );

  if (await isOffline()) {
    return { data: previous.data || defaultData, error: null };
  }

  try {
    const { data, error } = await supabase
      .from("profiles")
      .select("first_name, surname, full_name, avatar_url")
      .eq("id", userId)
      .maybeSingle();

    if (error) {
      return saveSlice(
        DASHBOARD_SCOPES.PROFILE,
        userId,
        previous.data || defaultData,
        error.message || "Could not load profile details.",
      );
    }

    const nextName = formatFirstAndLastName(data, fallbackName);
    const nextAvatar = data?.avatar_url || null;
    const nextData = {
      displayName: nextName,
      initials: getFirstAndLastInitials(nextName),
      avatarUrl: nextAvatar,
    };

    if (nextAvatar) {
      prefetchDiskImagesOnWiFi([nextAvatar]);
    }

    return saveSlice(DASHBOARD_SCOPES.PROFILE, userId, nextData, null);
  } catch (err) {
    return saveSlice(
      DASHBOARD_SCOPES.PROFILE,
      userId,
      previous.data || defaultData,
      err?.message || "Network error while loading profile.",
    );
  }
}

// -----------------------------------------------------
// UPCOMING SESSION SYNC
// -----------------------------------------------------

export async function syncSessionSlice(userId) {
  const previous = await readCachedSliceAsync(
    DASHBOARD_SCOPES.SESSION,
    userId,
    null,
  );

  if (await isOffline()) {
    const cachedSession =
      previous.data && !isSessionEnded(previous.data) ? previous.data : null;
    return { data: cachedSession, error: null };
  }

  try {
    const { data: apt, error: aptError } = await supabase
      .from("appointments")
      .select(
        `
        id,
        counselor_id,
        scheduled_start_time,
        scheduled_end_time,
        status,
        counseling_type,
        session_mode,
        session_link,
        reasons,
        other_reason,
        session_goals
      `,
      )
      .eq("client_id", userId)
      .in("status", ACTIVE_SESSION_STATUSES)
      .order("scheduled_start_time", { ascending: true })
      .limit(1)
      .maybeSingle();

    if (aptError) {
      return saveSlice(
        DASHBOARD_SCOPES.SESSION,
        userId,
        previous.data ?? null,
        aptError.message || "Could not load upcoming session.",
      );
    }

    if (!apt) {
      return saveSlice(DASHBOARD_SCOPES.SESSION, userId, null, null);
    }

    let counselorProfile = null;
    if (apt.counselor_id) {
      const { data: prof } = await supabase
        .from("profiles")
        .select("id, first_name, surname, full_name, avatar_url")
        .eq("id", apt.counselor_id)
        .maybeSingle();
      counselorProfile = prof || null;
    }

    const isPhone = apt.session_mode === "phone";
    const firstNameOnly = getCounselorFirstName(counselorProfile);
    const initials = getCounselorInitials(counselorProfile);
    const counselorAvatar = counselorProfile?.avatar_url || null;

    const nextCard = {
      id: apt.id,
      appointmentId: String(apt.id || ""),
      counselorId: apt.counselor_id || null,
      counselorFirstName: firstNameOnly,
      counselorFullName:
        counselorProfile?.full_name ||
        [counselorProfile?.first_name, counselorProfile?.surname]
          .filter(Boolean)
          .join(" ") ||
        firstNameOnly,
      counselorAvatar,
      initials,
      startTime: apt.scheduled_start_time || null,
      endTime: apt.scheduled_end_time || null,
      date: formatSessionDate(apt.scheduled_start_time),
      time: formatSessionTime(apt.scheduled_start_time, apt.scheduled_end_time),
      means: isPhone ? "Phone Call" : "Virtual Video Call",
      isVirtual: !isPhone,
      reason: formatReason(apt),
      type: apt.counseling_type,
      mode: apt.session_mode,
      status: apt.status,
      link: apt.session_link,
    };

    if (counselorAvatar) {
      prefetchDiskImagesOnWiFi([counselorAvatar]);
    }

    return saveSlice(DASHBOARD_SCOPES.SESSION, userId, nextCard, null);
  } catch (err) {
    return saveSlice(
      DASHBOARD_SCOPES.SESSION,
      userId,
      previous.data ?? null,
      err?.message || "Network error while loading session.",
    );
  }
}

// -----------------------------------------------------
// PROGRAMS SYNC
// -----------------------------------------------------

export async function syncProgramsSlice(userId) {
  const defaultData = { programs: [], registeredIds: [] };
  const previous = await readCachedSliceAsync(
    DASHBOARD_SCOPES.PROGRAMS,
    userId,
    defaultData,
  );

  if (await isOffline()) {
    const prevData = previous.data || defaultData;
    return {
      data: {
        programs: filterActivePrograms(prevData.programs),
        registeredIds: prevData.registeredIds || [],
      },
      error: null,
    };
  }

  try {
    const { data: programData, error: programError } = await supabase
      .from("programs")
      .select(
        "id, title, category, description, poster_url, starts_at, ends_at, total_days, schedule, location_type, location_details, call_status, call_mode, is_paid, amount, currency",
      )
      .gte("ends_at", new Date().toISOString())
      .order("starts_at", { ascending: true })
      .limit(3);

    if (programError) {
      return saveSlice(
        DASHBOARD_SCOPES.PROGRAMS,
        userId,
        previous.data || defaultData,
        programError.message || "Could not load upcoming programs.",
      );
    }

    const list = Array.isArray(programData) ? programData : [];
    let nextRegIds = [];
    const programIds = list.map((p) => p.id);

    if (programIds.length > 0) {
      const { data: userRegs, error: regError } = await supabase
        .from("program_participants")
        .select("program_id")
        .eq("client_id", userId)
        .in("program_id", programIds);

      if (regError) {
        return saveSlice(
          DASHBOARD_SCOPES.PROGRAMS,
          userId,
          {
            programs: list,
            registeredIds: previous.data?.registeredIds || [],
          },
          regError.message || "Could not verify program registrations.",
        );
      }

      if (Array.isArray(userRegs)) {
        nextRegIds = userRegs.map((r) => r.program_id);
      }
    }

    prefetchDiskImagesOnWiFi(list.map((p) => p.poster_url));

    return saveSlice(
      DASHBOARD_SCOPES.PROGRAMS,
      userId,
      { programs: list, registeredIds: nextRegIds },
      null,
    );
  } catch (err) {
    return saveSlice(
      DASHBOARD_SCOPES.PROGRAMS,
      userId,
      previous.data || defaultData,
      err?.message || "Network error while loading programs.",
    );
  }
}

// -----------------------------------------------------
// ACTIVE CALLS SYNC
// -----------------------------------------------------

export async function syncActiveCallsSlice(userId) {
  const previous = await readCachedSliceAsync(
    DASHBOARD_SCOPES.ACTIVE_CALL,
    userId,
    [],
  );

  if (await isOffline()) {
    return {
      data: Array.isArray(previous.data) ? previous.data : [],
      error: null,
    };
  }

  try {
    const nowMs = Date.now();
    const ongoingItems = [];
    let sliceError = null;

    const { data: aptRows, error: aptError } = await supabase
      .from("appointments")
      .select(
        `
          id,
          counselor_id,
          scheduled_start_time,
          scheduled_end_time,
          status,
          counseling_type,
          session_mode,
          session_link,
          reasons,
          other_reason,
          session_goals
        `,
      )
      .eq("client_id", userId)
      .in("status", ["scheduled", "rescheduled"])
      .order("scheduled_start_time", { ascending: true });

    if (aptError) {
      sliceError = aptError.message || "Could not check live sessions.";
    } else if (Array.isArray(aptRows)) {
      const liveApts = aptRows.filter((apt) =>
        isAppointmentOngoing(apt, nowMs),
      );
      const counselorIds = [
        ...new Set(liveApts.map((a) => a.counselor_id).filter(Boolean)),
      ];
      let counselorMap = {};

      if (counselorIds.length > 0) {
        const { data: counselors } = await supabase
          .from("profiles")
          .select("id, first_name, surname, full_name")
          .in("id", counselorIds);

        if (Array.isArray(counselors)) {
          counselorMap = Object.fromEntries(
            counselors.map((c) => [c.id, formatHostName(c)]),
          );
        }
      }

      for (const apt of liveApts) {
        const isPhone = apt.session_mode === "phone";
        const hostName = counselorMap[apt.counselor_id] || "Counselor";
        const reasonsList = Array.isArray(apt.reasons)
          ? apt.reasons.filter((r) => r && r !== "Other")
          : [];
        const topic =
          (reasonsList.length > 0 && reasonsList.join(", ")) ||
          apt.other_reason?.trim() ||
          apt.session_goals?.trim() ||
          `Session with ${hostName}`;

        ongoingItems.push({
          id: `session-${apt.id}`,
          rawId: apt.id,
          kind: "session",
          title: topic,
          hostName,
          scheduleLabel: formatTimeRange(
            apt.scheduled_start_time,
            apt.scheduled_end_time,
          ),
          modeLabel: isPhone ? "Phone Call" : "Video Call",
          isVideo: !isPhone,
          sessionMode: apt.session_mode,
          sessionLink: apt.session_link || null,
          counselingType: apt.counseling_type || "Counseling",
        });
      }
    }

    const { data: regs, error: regError } = await supabase
      .from("program_participants")
      .select(
        `
          program_id,
          program:program_id (
            id,
            title,
            category,
            location_type,
            location_details,
            call_status,
            starts_at,
            ends_at
          )
        `,
      )
      .eq("client_id", userId);

    if (regError) {
      sliceError =
        sliceError || regError.message || "Could not check live programs.";
    } else if (Array.isArray(regs)) {
      for (const row of regs) {
        const prog = row?.program;
        if (!prog) continue;

        const locationType = String(prog.location_type || "").toLowerCase();
        const isVirtualProgram = [
          "virtual",
          "in_app_video",
          "in_app_audio",
          "phone",
          "audio",
        ].includes(locationType);
        const isLive = String(prog.call_status || "").toLowerCase() === "live";

        if (isVirtualProgram && isLive) {
          ongoingItems.push({
            id: `event-${prog.id}`,
            rawId: prog.id,
            kind: "event",
            title: prog.title || "Live Program",
            hostName: prog.category || "Program",
            scheduleLabel: formatTimeRange(prog.starts_at, prog.ends_at),
            modeLabel: prog.location_details || prog.location_type || "Virtual",
            isVideo: !["in_app_audio", "audio", "phone"].includes(locationType),
            locationType: prog.location_type,
            locationDetails: prog.location_details || null,
          });
        }
      }
    }

    if (
      sliceError &&
      ongoingItems.length === 0 &&
      Array.isArray(previous.data)
    ) {
      return saveSlice(
        DASHBOARD_SCOPES.ACTIVE_CALL,
        userId,
        previous.data,
        sliceError,
      );
    }

    return saveSlice(
      DASHBOARD_SCOPES.ACTIVE_CALL,
      userId,
      ongoingItems,
      sliceError,
    );
  } catch (err) {
    return saveSlice(
      DASHBOARD_SCOPES.ACTIVE_CALL,
      userId,
      Array.isArray(previous.data) ? previous.data : [],
      err?.message || "Network error while checking active calls.",
    );
  }
}

// -----------------------------------------------------
// DASHBOARD SYNC
// -----------------------------------------------------

export async function syncDashboardData({
  preferredUserId = null,
  scopes = null,
  fallbackName = "Client",
} = {}) {
  const auth = await verifyDashboardAuth(preferredUserId);

  if (!auth.userId) {
    return { userId: null, authError: auth.error, results: {} };
  }

  const targetScopes =
    Array.isArray(scopes) && scopes.length > 0
      ? scopes
      : [
          DASHBOARD_SCOPES.PROFILE,
          DASHBOARD_SCOPES.SESSION,
          DASHBOARD_SCOPES.PROGRAMS,
          DASHBOARD_SCOPES.ACTIVE_CALL,
        ];

  const dedupKey = `${auth.userId}:${[...targetScopes].sort().join(",")}`;

  if (inFlightByKey.has(dedupKey)) {
    return inFlightByKey.get(dedupKey);
  }

  const runPromise = (async () => {
    try {
      const tasks = targetScopes.map(async (scope) => {
        if (scope === DASHBOARD_SCOPES.PROFILE) {
          return [scope, await syncProfileSlice(auth.userId, fallbackName)];
        }
        if (scope === DASHBOARD_SCOPES.SESSION) {
          return [scope, await syncSessionSlice(auth.userId)];
        }
        if (scope === DASHBOARD_SCOPES.PROGRAMS) {
          return [scope, await syncProgramsSlice(auth.userId)];
        }
        if (scope === DASHBOARD_SCOPES.ACTIVE_CALL) {
          return [scope, await syncActiveCallsSlice(auth.userId)];
        }
        return [scope, { data: null, error: null }];
      });

      const entries = await Promise.all(tasks);
      return {
        userId: auth.userId,
        authError: auth.error,
        results: Object.fromEntries(entries),
      };
    } finally {
      inFlightByKey.delete(dedupKey);
    }
  })();

  inFlightByKey.set(dedupKey, runPromise);
  return runPromise;
}

// -----------------------------------------------------
// REALTIME DASHBOARD SYNC
// -----------------------------------------------------

export function attachDashboardLiveSync(userId, onSyncEvent) {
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

  const trigger = async (scopes) => {
    if (await isOffline()) return;
    syncDashboardData({ preferredUserId: userId, scopes })
      .then((res) => {
        callbacks.forEach((cb) => {
          try {
            cb(res);
          } catch (err) {
            console.error("[attachDashboardLiveSync] callback error:", err);
          }
        });
      })
      .catch((err) => {
        console.error("[attachDashboardLiveSync] sync error:", err);
      });
  };

  const channel = supabase
    .channel(`dashboard-live-${userId}`)
    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "profiles",
        filter: `id=eq.${userId}`,
      },
      () => trigger([DASHBOARD_SCOPES.PROFILE]),
    )
    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "appointments",
        filter: `client_id=eq.${userId}`,
      },
      () => trigger([DASHBOARD_SCOPES.SESSION, DASHBOARD_SCOPES.ACTIVE_CALL]),
    )
    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "program_participants",
        filter: `client_id=eq.${userId}`,
      },
      () => trigger([DASHBOARD_SCOPES.PROGRAMS, DASHBOARD_SCOPES.ACTIVE_CALL]),
    )
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "programs" },
      () => trigger([DASHBOARD_SCOPES.PROGRAMS, DASHBOARD_SCOPES.ACTIVE_CALL]),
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

// -----------------------------------------------------
// CACHE CLEANUP
// -----------------------------------------------------

export async function clearDashboardStorage(userId) {
  if (userId) {
    await clearAllWidgetCaches(userId);
  }

  Object.values(DASHBOARD_SCOPES).forEach((scope) => {
    notifyScope(scope, { userId, data: null, error: null });
  });
}
