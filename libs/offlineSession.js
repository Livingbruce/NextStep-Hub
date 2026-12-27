import AsyncStorage from "@react-native-async-storage/async-storage";

const OFFLINE_SESSION_KEY = "@nextstep_offline_session:v1";
export const SESSION_INACTIVITY_MS = 3 * 24 * 60 * 60 * 1000;

export function buildOfflineSessionRecord(user, nowMs = Date.now()) {
  if (!user?.id) return null;

  return {
    id: user.id,
    email: user.email || null,
    role: String(user.role || "")
      .trim()
      .toLowerCase(),
    approved: typeof user.approved === "boolean" ? user.approved : true,
    suspended: typeof user.suspended === "boolean" ? user.suspended : false,
    first_name: user.first_name || null,
    surname: user.surname || null,
    full_name: user.full_name || null,
    avatar_url: user.avatar_url || null,
    lastOnlineAt: nowMs,
    lastActivityAt: nowMs,
    expiresAt: nowMs + SESSION_INACTIVITY_MS,
  };
}

export async function readOfflineSession() {
  try {
    const raw = await AsyncStorage.getItem(OFFLINE_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed?.id || !parsed?.role || typeof parsed?.expiresAt !== "number") {
      return null;
    }
    return parsed;
  } catch (err) {
    console.warn("[OfflineSession] Failed to read:", err);
    return null;
  }
}

export async function saveOfflineSession(user, nowMs = Date.now()) {
  const record = buildOfflineSessionRecord(user, nowMs);
  if (!record) return null;

  try {
    await AsyncStorage.setItem(OFFLINE_SESSION_KEY, JSON.stringify(record));
    return record;
  } catch (err) {
    console.warn("[OfflineSession] Failed to save:", err);
    return null;
  }
}

export async function resetOfflineSessionTimer(
  userOrPatch,
  nowMs = Date.now(),
) {
  const existing = await readOfflineSession();
  const base = existing || buildOfflineSessionRecord(userOrPatch, nowMs);
  if (!base) return null;

  const updated = {
    ...base,
    ...(userOrPatch && typeof userOrPatch === "object"
      ? {
          email: userOrPatch.email ?? base.email,
          role: userOrPatch.role
            ? String(userOrPatch.role).trim().toLowerCase()
            : base.role,
          approved:
            typeof userOrPatch.approved === "boolean"
              ? userOrPatch.approved
              : base.approved,
          suspended:
            typeof userOrPatch.suspended === "boolean"
              ? userOrPatch.suspended
              : base.suspended,
          first_name: userOrPatch.first_name ?? base.first_name,
          surname: userOrPatch.surname ?? base.surname,
          full_name: userOrPatch.full_name ?? base.full_name,
          avatar_url: userOrPatch.avatar_url ?? base.avatar_url,
        }
      : {}),
    lastOnlineAt: nowMs,
    lastActivityAt: nowMs,
    expiresAt: nowMs + SESSION_INACTIVITY_MS,
  };

  try {
    await AsyncStorage.setItem(OFFLINE_SESSION_KEY, JSON.stringify(updated));
    return updated;
  } catch (err) {
    console.warn("[OfflineSession] Failed to reset timer:", err);
    return null;
  }
}

export async function touchOfflineActivity(nowMs = Date.now()) {
  const existing = await readOfflineSession();
  if (!existing) return null;

  if (nowMs >= existing.expiresAt) {
    await clearOfflineSession();
    return null;
  }

  const updated = { ...existing, lastActivityAt: nowMs };
  try {
    await AsyncStorage.setItem(OFFLINE_SESSION_KEY, JSON.stringify(updated));
    return updated;
  } catch {
    return existing;
  }
}

export async function isOfflineSessionExpired(record, nowMs = Date.now()) {
  if (!record) return true;
  return nowMs >= record.expiresAt;
}

export async function clearOfflineSession() {
  try {
    await AsyncStorage.removeItem(OFFLINE_SESSION_KEY);
  } catch (err) {
    console.warn("[OfflineSession] Failed to clear:", err);
  }
}
