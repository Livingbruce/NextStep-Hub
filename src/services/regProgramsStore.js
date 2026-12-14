import AsyncStorage from "@react-native-async-storage/async-storage";
import { AppState } from "react-native";
import { supabase } from "../../libs/supabase";

const PREFIX = "@nextstep_reg_program_store:";

const memoryStore = new Map();
const listenersByKey = new Map();
const inflightByKey = new Map();
const realtimeChannels = new Map();

export function makeRegProgramKey(programId, userId) {
  return `${PREFIX}${programId || "unknown"}:${userId || "anon"}`;
}

export function createEmptyRegSnapshot(programId) {
  return {
    programId,
    program: null,
    moderators: [],
    participant: null,
    errors: {
      program: null,
      moderators: null,
      participant: null,
    },
    loading: true,
    updatedAt: null,
  };
}

function notifySubscribers(key, snapshot) {
  const subs = listenersByKey.get(key);
  if (!subs) return;
  subs.forEach((fn) => {
    try {
      fn(snapshot);
    } catch (err) {
      console.warn("[regProgramsStore] Subscriber error:", err);
    }
  });
}

export function getRegSnapshot(programId, userId) {
  if (!programId) return createEmptyRegSnapshot(null);
  const key = makeRegProgramKey(programId, userId);
  return memoryStore.get(key) || createEmptyRegSnapshot(programId);
}

async function persistSnapshot(key, snapshot) {
  memoryStore.set(key, snapshot);
  notifySubscribers(key, snapshot);

  try {
    await AsyncStorage.setItem(key, JSON.stringify(snapshot));
  } catch (err) {
    console.warn("[regProgramsStore] AsyncStorage write failed:", err);
  }
}

export async function hydrateRegSnapshot(programId, userId) {
  if (!programId) return createEmptyRegSnapshot(null);
  const key = makeRegProgramKey(programId, userId);

  const mem = memoryStore.get(key);
  if (mem?.updatedAt) {
    return mem;
  }

  try {
    const raw = await AsyncStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw);
      const hydrated = {
        ...createEmptyRegSnapshot(programId),
        ...parsed,
        errors: {
          ...createEmptyRegSnapshot(programId).errors,
          ...(parsed?.errors || {}),
        },
        loading: false,
      };
      memoryStore.set(key, hydrated);
      notifySubscribers(key, hydrated);
      return hydrated;
    }
  } catch (err) {
    console.warn("[regProgramsStore] AsyncStorage read failed:", err);
  }

  return getRegSnapshot(programId, userId);
}

/**
 * Fetches all data for regPrograms once, isolating errors per slice
 * so one failing table never breaks the others.
 */
export async function syncRegProgramFromServer(programId, userId) {
  if (!programId) return createEmptyRegSnapshot(null);
  const key = makeRegProgramKey(programId, userId);

  if (inflightByKey.has(key)) {
    return inflightByKey.get(key);
  }

  const run = (async () => {
    const current =
      memoryStore.get(key) || (await hydrateRegSnapshot(programId, userId));

    const [progRes, modRes, partRes] = await Promise.allSettled([
      supabase.from("programs").select("*").eq("id", programId).single(),
      supabase
        .from("program_moderators")
        .select("*")
        .eq("program_id", programId),
      userId
        ? supabase
            .from("program_participants")
            .select("id, status, mpesa_reference, client_id, program_id")
            .eq("program_id", programId)
            .eq("client_id", userId)
            .maybeSingle()
        : Promise.resolve({ data: null, error: null }),
    ]);

    const nextErrors = {
      program: null,
      moderators: null,
      participant: null,
    };

    let program = current.program;
    if (progRes.status === "fulfilled") {
      if (progRes.value.error) {
        nextErrors.program = progRes.value.error.message;
      } else {
        program = progRes.value.data;
      }
    } else {
      nextErrors.program = progRes.reason?.message || "Failed to load program";
    }

    let moderators = current.moderators;
    if (modRes.status === "fulfilled") {
      if (modRes.value.error) {
        nextErrors.moderators = modRes.value.error.message;
      } else {
        moderators = modRes.value.data || [];
      }
    } else {
      nextErrors.moderators =
        modRes.reason?.message || "Failed to load facilitators";
    }

    let participant = userId ? current.participant : null;
    if (partRes.status === "fulfilled") {
      if (partRes.value.error) {
        nextErrors.participant = partRes.value.error.message;
      } else {
        participant = partRes.value.data || null;
      }
    } else {
      nextErrors.participant =
        partRes.reason?.message || "Failed to load registration";
    }

    const nextSnapshot = {
      ...current,
      programId,
      program,
      moderators,
      participant,
      errors: nextErrors,
      loading: false,
      updatedAt: Date.now(),
    };

    await persistSnapshot(key, nextSnapshot);
    return nextSnapshot;
  })();

  inflightByKey.set(key, run);
  try {
    return await run;
  } finally {
    inflightByKey.delete(key);
  }
}

/**
 * Patches a specific slice or error in the central store and syncs AsyncStorage.
 */
export async function patchRegProgramStore(programId, userId, patch) {
  if (!programId) return null;
  const key = makeRegProgramKey(programId, userId);
  const current = memoryStore.get(key) || createEmptyRegSnapshot(programId);

  const nextSnapshot = {
    ...current,
    ...patch,
    errors: {
      ...current.errors,
      ...(patch.errors || {}),
    },
    loading: false,
    updatedAt: Date.now(),
  };

  await persistSnapshot(key, nextSnapshot);
  return nextSnapshot;
}

function ensureLiveSync(programId, userId) {
  const key = makeRegProgramKey(programId, userId);
  const existing = realtimeChannels.get(key);
  if (existing) {
    existing.refCount += 1;
    return;
  }

  let appState = AppState.currentState;
  const channel = supabase
    .channel(`live-${key}-${Date.now()}`)
    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "programs",
        filter: `id=eq.${programId}`,
      },
      async (payload) => {
        if (payload.eventType === "UPDATE" && payload.new) {
          await patchRegProgramStore(programId, userId, {
            program: payload.new,
            errors: { program: null },
          });
        } else {
          await syncRegProgramFromServer(programId, userId);
        }
      },
    )
    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "program_moderators",
        filter: `program_id=eq.${programId}`,
      },
      async () => {
        await syncRegProgramFromServer(programId, userId);
      },
    );

  if (userId) {
    channel.on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "program_participants",
        filter: `program_id=eq.${programId}`,
      },
      async (payload) => {
        const row = payload.new?.client_id ? payload.new : payload.old;
        if (row?.client_id && row.client_id !== userId) return;

        if (payload.eventType === "DELETE") {
          await patchRegProgramStore(programId, userId, {
            participant: null,
            errors: { participant: null },
          });
        } else {
          await syncRegProgramFromServer(programId, userId);
        }
      },
    );
  }

  channel.subscribe();

  const appStateSub = AppState.addEventListener("change", (nextState) => {
    const prev = appState;
    appState = nextState;
    if (prev !== "active" && nextState === "active") {
      syncRegProgramFromServer(programId, userId);
    }
  });

  realtimeChannels.set(key, {
    channel,
    appStateSub,
    refCount: 1,
  });
}

function releaseLiveSync(programId, userId) {
  const key = makeRegProgramKey(programId, userId);
  const entry = realtimeChannels.get(key);
  if (!entry) return;

  entry.refCount -= 1;
  if (entry.refCount <= 0) {
    entry.appStateSub.remove();
    supabase.removeChannel(entry.channel);
    realtimeChannels.delete(key);
  }
}

export function subscribeRegProgramStore(programId, userId, listener) {
  if (!programId) return () => {};
  const key = makeRegProgramKey(programId, userId);

  if (!listenersByKey.has(key)) {
    listenersByKey.set(key, new Set());
  }
  listenersByKey.get(key).add(listener);
  ensureLiveSync(programId, userId);

  return () => {
    const subs = listenersByKey.get(key);
    if (subs) {
      subs.delete(listener);
      if (subs.size === 0) {
        listenersByKey.delete(key);
      }
    }
    releaseLiveSync(programId, userId);
  };
}
