import AsyncStorage from "@react-native-async-storage/async-storage";

const PREFIX = "@nextstep_widget_cache_v2:";
const memoryCache = new Map();

const KNOWN_SCOPES = [
  "profile_icon",
  "session_card",
  "event_card",
  "active_call",
  "programs_enrolled",
  "programs_catalog",
];

function makeKey(scope, uid) {
  return `${PREFIX}${scope}:${uid || "anon"}`;
}

export function getMemoryCache(scope, uid) {
  return memoryCache.get(makeKey(scope, uid))?.data ?? null;
}

export function setMemoryCache(scope, uid, value) {
  memoryCache.set(makeKey(scope, uid), {
    data: value,
    updatedAt: Date.now(),
  });
}

export async function readWidgetCache(scope, uid) {
  const key = makeKey(scope, uid);
  const mem = memoryCache.get(key);
  if (mem) return mem.data;

  try {
    const raw = await AsyncStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && "data" in parsed) {
      memoryCache.set(key, parsed);
      return parsed.data;
    }
    return null;
  } catch {
    return null;
  }
}

export async function writeWidgetCache(scope, uid, value) {
  const payload = {
    data: value,
    updatedAt: Date.now(),
  };
  const key = makeKey(scope, uid);
  memoryCache.set(key, payload);

  try {
    await AsyncStorage.setItem(key, JSON.stringify(payload));
  } catch (err) {
    console.warn(`[widgetCache] Failed persisting ${scope}:`, err);
  }
}

export async function clearWidgetCache(scope, uid) {
  const key = makeKey(scope, uid);
  memoryCache.delete(key);
  try {
    await AsyncStorage.removeItem(key);
  } catch {}
}

export async function clearAllWidgetCaches(uid) {
  if (!uid) return;
  await Promise.all(KNOWN_SCOPES.map((scope) => clearWidgetCache(scope, uid)));
}
