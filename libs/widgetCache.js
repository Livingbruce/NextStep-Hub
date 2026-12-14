import AsyncStorage from "@react-native-async-storage/async-storage";

const PREFIX = "@nextstep_widget_cache:";
const memoryCache = new Map();

function makeKey(scope, uid) {
  return `${PREFIX}${scope}:${uid || "anon"}`;
}

export function getMemoryCache(scope, uid) {
  return memoryCache.get(makeKey(scope, uid)) ?? null;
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
