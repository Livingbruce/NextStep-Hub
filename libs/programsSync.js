import { AppState } from "react-native";
import { isProgramOver } from "../src/components/counselor/programs/schedule";
import { supabase } from "./supabase";
import {
  clearWidgetCache,
  getMemoryCache,
  readWidgetCache,
  writeWidgetCache,
} from "./widgetCache";

export const PROGRAM_SCOPES = {
  ENROLLED: "programs_enrolled",
  CATALOG: "programs_catalog",
};

const EMPTY_ENROLLED = {
  items: [],
  upcoming: [],
  past: [],
  count: 0,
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
  getListeners(scope).forEach((fn) => {
    try {
      fn(payload);
    } catch (err) {
      console.error(`[programsSync] listener error for ${scope}:`, err);
    }
  });
}

export function subscribeProgramScope(scope, listener) {
  const set = getListeners(scope);
  set.add(listener);
  return () => {
    set.delete(listener);
  };
}

function normalizeEnvelope(raw, fallbackData = null) {
  if (
    raw &&
    typeof raw === "object" &&
    "hasData" in raw &&
    "data" in raw &&
    "error" in raw
  ) {
    return { data: raw.data, error: raw.error || null };
  }
  if (raw !== undefined && raw !== null) {
    return { data: raw, error: null };
  }
  return { data: fallbackData, error: null };
}

export function getCachedProgramSliceSync(scope, userId, fallbackData = null) {
  if (!userId) return { data: fallbackData, error: null };
  return normalizeEnvelope(getMemoryCache(scope, userId), fallbackData);
}

export async function readCachedProgramSliceAsync(
  scope,
  userId,
  fallbackData = null,
) {
  if (!userId) return { data: fallbackData, error: null };
  const mem = getMemoryCache(scope, userId);
  if (mem !== undefined && mem !== null) {
    return normalizeEnvelope(mem, fallbackData);
  }
  const persisted = await readWidgetCache(scope, userId);
  return normalizeEnvelope(persisted, fallbackData);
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

function classifyEnrolled(items, nowMs = Date.now()) {
  const upcoming = [];
  const past = [];

  for (const row of items) {
    (isProgramOver(row.program, nowMs) ? past : upcoming).push(row);
  }

  upcoming.sort(
    (a, b) => new Date(a.program.starts_at) - new Date(b.program.starts_at),
  );
  past.sort(
    (a, b) => new Date(b.program.starts_at) - new Date(a.program.starts_at),
  );

  return {
    items,
    upcoming,
    past,
    count: items.length,
  };
}

export async function verifyProgramsAuth(preferredUserId = null) {
  try {
    const {
      data: { session },
      error,
    } = await supabase.auth.getSession();

    if (error) {
      return { userId: null, error: error.message || "Auth check failed." };
    }
    if (!session?.access_token || !session?.user?.id) {
      return { userId: null, error: null };
    }
    return { userId: preferredUserId || session.user.id, error: null };
  } catch (err) {
    return { userId: null, error: err?.message || "Unable to verify session." };
  }
}

export async function syncEnrolledProgramsSlice(userId) {
  const previous = await readCachedProgramSliceAsync(
    PROGRAM_SCOPES.ENROLLED,
    userId,
    EMPTY_ENROLLED,
  );

  try {
    const { data, error } = await supabase
      .from("program_participants")
      .select(
        `
        id,
        status,
        created_at,
        program:program_id (
          id,
          title,
          description,
          category,
          starts_at,
          ends_at,
          total_days,
          schedule,
          call_status,
          location_type,
          location_details,
          is_paid,
          amount,
          currency,
          poster_url
        )
      `,
      )
      .eq("client_id", userId);

    if (error) {
      return saveSlice(
        PROGRAM_SCOPES.ENROLLED,
        userId,
        previous.data || EMPTY_ENROLLED,
        error.message || "Could not load enrolled programs.",
      );
    }

    const list = (data || [])
      .map((row) => ({
        id: row.id,
        program: Array.isArray(row.program) ? row.program[0] : row.program,
        status: row.status,
        createdAt: row.created_at,
      }))
      .filter((r) => r.program);

    const grouped = classifyEnrolled(list, Date.now());
    return saveSlice(PROGRAM_SCOPES.ENROLLED, userId, grouped, null);
  } catch (err) {
    return saveSlice(
      PROGRAM_SCOPES.ENROLLED,
      userId,
      previous.data || EMPTY_ENROLLED,
      err?.message || "Network error while loading enrolled programs.",
    );
  }
}

export async function syncProgramsCatalogSlice(userId) {
  const fallback = { programs: [], registeredIds: [] };
  const previous = await readCachedProgramSliceAsync(
    PROGRAM_SCOPES.CATALOG,
    userId,
    fallback,
  );

  try {
    const { data: programs, error: progErr } = await supabase
      .from("programs")
      .select(
        "id, title, category, description, poster_url, starts_at, ends_at, total_days, schedule, location_type, location_details, call_status, is_paid, amount, currency",
      )
      .gte("ends_at", new Date().toISOString())
      .order("starts_at", { ascending: true });

    if (progErr) {
      return saveSlice(
        PROGRAM_SCOPES.CATALOG,
        userId,
        previous.data || fallback,
        progErr.message || "Could not load programs catalog.",
      );
    }

    const list = Array.isArray(programs) ? programs : [];
    let registeredIds = [];

    if (list.length > 0) {
      const ids = list.map((p) => p.id);
      const { data: regs, error: regErr } = await supabase
        .from("program_participants")
        .select("program_id")
        .eq("client_id", userId)
        .in("program_id", ids);

      if (regErr) {
        return saveSlice(
          PROGRAM_SCOPES.CATALOG,
          userId,
          { programs: list, registeredIds: previous.data?.registeredIds || [] },
          regErr.message || "Could not verify program registrations.",
        );
      }

      registeredIds = (regs || []).map((r) => r.program_id);
    }

    return saveSlice(
      PROGRAM_SCOPES.CATALOG,
      userId,
      { programs: list, registeredIds },
      null,
    );
  } catch (err) {
    return saveSlice(
      PROGRAM_SCOPES.CATALOG,
      userId,
      previous.data || fallback,
      err?.message || "Network error while loading programs catalog.",
    );
  }
}

export async function syncProgramsData({
  preferredUserId = null,
  scopes = null,
} = {}) {
  const auth = await verifyProgramsAuth(preferredUserId);
  if (!auth.userId) {
    return { userId: null, authError: auth.error, results: {} };
  }

  const targetScopes =
    Array.isArray(scopes) && scopes.length > 0
      ? scopes
      : [PROGRAM_SCOPES.ENROLLED, PROGRAM_SCOPES.CATALOG];

  const dedupKey = `${auth.userId}:${[...targetScopes].sort().join(",")}`;
  if (inFlightByKey.has(dedupKey)) {
    return inFlightByKey.get(dedupKey);
  }

  const runPromise = (async () => {
    try {
      const entries = await Promise.all(
        targetScopes.map(async (scope) => {
          if (scope === PROGRAM_SCOPES.ENROLLED) {
            return [scope, await syncEnrolledProgramsSlice(auth.userId)];
          }
          if (scope === PROGRAM_SCOPES.CATALOG) {
            return [scope, await syncProgramsCatalogSlice(auth.userId)];
          }
          return [scope, { data: null, error: null }];
        }),
      );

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

export function attachProgramsLiveSync(userId, onSyncEvent) {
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
    syncProgramsData({ preferredUserId: userId, scopes }).then((res) => {
      callbacks.forEach((cb) => {
        try {
          cb(res);
        } catch (err) {
          console.error("[attachProgramsLiveSync] callback error:", err);
        }
      });
    });
  };

  const channel = supabase
    .channel(`programs-live-${userId}`)
    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "program_participants",
        filter: `client_id=eq.${userId}`,
      },
      () => trigger([PROGRAM_SCOPES.ENROLLED, PROGRAM_SCOPES.CATALOG]),
    )
    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "programs",
      },
      () => trigger([PROGRAM_SCOPES.ENROLLED, PROGRAM_SCOPES.CATALOG]),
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

export async function clearProgramsStorage(userId) {
  if (!userId) return;
  await Promise.all(
    Object.values(PROGRAM_SCOPES).map((scope) =>
      clearWidgetCache(scope, userId),
    ),
  );
  Object.values(PROGRAM_SCOPES).forEach((scope) => {
    notifyScope(scope, { userId, data: null, error: null });
  });
}
