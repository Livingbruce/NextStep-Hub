import { Image } from "expo-image";
import {
  Slot,
  useRootNavigationState,
  useRouter,
  useSegments,
} from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { AppState, View } from "react-native";
import {
  SafeAreaProvider,
  useSafeAreaInsets,
} from "react-native-safe-area-context";

import { setupLocalNotifications } from "../../libs/localNotifications";
import { isOffline } from "../../libs/network";
import {
  clearOfflineSession,
  isOfflineSessionExpired,
  readOfflineSession,
  resetOfflineSessionTimer,
  saveOfflineSession,
  touchOfflineActivity,
} from "../../libs/offlineSession";
import { clearProgramsStorage } from "../../libs/programsSync";
import { supabase } from "../../libs/supabase";
import { clearAllWidgetCaches } from "../../libs/widgetCache";

import CallModal from "../components/call/CallModal";
import MiniCallBar from "../components/call/MiniCallBar";
import Preloader from "../components/preLoader";

import notifee from "react-native-notify-kit";
import { CallProvider } from "../context/CallContext";
import { IncomingCallProvider } from "../context/IncomingCallContext";
import { NotificationsProvider } from "../context/NotificationsContext";
import {
  AudioPlayerProvider,
  useGlobalAudioPlayer,
} from "../context/resources/AudioPlayerContext";
import { unregisterPushToken } from "../services/callTask";

SplashScreen.preventAutoHideAsync().catch(() => {});

const AUTH_ENTRY_SCREENS = [
  "landing",
  "login",
  "signup",
  "forgotPassword",
  "resetPassword",
];
const PRELOADER_BACKGROUND = "#090D16";
const SESSION_CHECK_TIMEOUT = 8000;

const AuthContext = createContext({
  user: null,
  login: async () => {},
  logout: async () => {},
  checkStatus: async () => null,
});

export const useAuth = () => useContext(AuthContext);

function StatusBarGuard({ show, isResourcesHub }) {
  const insets = useSafeAreaInsets();

  if (!show || insets.top === 0) return null;

  return (
    <View
      pointerEvents="none"
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        height: insets.top,
        backgroundColor: isResourcesHub ? "#2F5D50" : "#F8FAFC",
        zIndex: 1000,
      }}
    />
  );
}

function withTimeout(promise, label, timeout = SESSION_CHECK_TIMEOUT) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`${label} timed out. Check your connection.`));
    }, timeout);

    promise
      .then((result) => {
        clearTimeout(timer);
        resolve(result);
      })
      .catch((error) => {
        clearTimeout(timer);
        reject(error);
      });
  });
}

async function getVerifiedUser(session) {
  if (!session?.access_token || !session?.user?.id) {
    return null;
  }

  try {
    const {
      data: { user: verifiedAuthUser },
      error: authError,
    } = await withTimeout(
      supabase.auth.getUser(session.access_token),
      "Session validation",
    );

    if (authError || !verifiedAuthUser?.id) {
      console.warn("[Auth] Session could not be validated:", authError);
      return null;
    }

    const { data: profile, error: profileError } = await withTimeout(
      supabase
        .from("profiles")
        .select("*")
        .eq("id", verifiedAuthUser.id)
        .maybeSingle(),
      "Profile lookup",
    );

    if (profileError) {
      console.warn("[Auth] Profile lookup failed:", profileError);
      return null;
    }

    if (!profile) {
      console.warn("[Auth] No profile exists for this account.");
      return null;
    }

    const role = String(profile.role || "")
      .trim()
      .toLowerCase();

    if (!role) {
      console.warn("[Auth] Account has no assigned role.");
      return null;
    }

    if (role !== "client") {
      if (
        typeof profile.approved !== "boolean" ||
        typeof profile.suspended !== "boolean"
      ) {
        console.warn("[Auth] Staff account status is incomplete.");
        return null;
      }
    }

    return {
      ...verifiedAuthUser.user_metadata,
      ...profile,
      id: verifiedAuthUser.id,
      email: verifiedAuthUser.email,
      role,
    };
  } catch (error) {
    console.warn("[Auth] Could not verify the current account:", error);
    return null;
  }
}

function getRoleRoute(role) {
  switch (String(role || "").toLowerCase()) {
    case "client":
      return "/(client)";
    case "counselor":
      return "/(counselor)";
    case "admin":
      return "/(admin)";
    default:
      return "/(auth)/landing";
  }
}

function RootLayoutShell() {
  const [user, setUser] = useState(null);
  const [isSessionRestored, setIsSessionRestored] = useState(false);
  const [isStartupDone, setIsStartupDone] = useState(false);

  const segments = useSegments();
  const router = useRouter();
  const navigationState = useRootNavigationState();
  const { dismiss: dismissAudio } = useGlobalAudioPlayer();

  const mountedRef = useRef(true);
  const authCheckIdRef = useRef(0);

  const isResourcesHub =
    segments[0] === "(client)" && segments[1] === "programs";

  const currentGroup = segments[0];
  const currentScreen = segments[1];
  const role = String(user?.role || "").toLowerCase();
  const isResetPasswordScreen =
    currentGroup === "(auth)" && currentScreen === "resetPassword";

  const isAppReady =
    isSessionRestored &&
    Boolean(navigationState?.key) &&
    (isResetPasswordScreen ||
      (!user
        ? currentGroup === "(auth)" &&
          AUTH_ENTRY_SCREENS.includes(currentScreen)
        : role === "client"
          ? currentGroup === "(client)"
          : typeof user.approved === "boolean" &&
            typeof user.suspended === "boolean" &&
            (user.suspended
              ? currentScreen === "suspendedScreen"
              : user.approved
                ? getRoleRoute(role) !== "/(auth)/landing" &&
                  currentGroup === getRoleRoute(role).replace("/", "")
                : currentScreen === "pendingApproval")));

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    setupLocalNotifications().catch((error) => {
      console.warn("[Notifications] Setup failed:", error);
    });
  }, []);

  // 1. Restore and validate existing session (with 3-day offline fallback).
  useEffect(() => {
    let active = true;

    const restoreSession = async () => {
      try {
        if (!navigationState?.key) return;

        const cachedOffline = await readOfflineSession();
        const offlineExpired = cachedOffline
          ? await isOfflineSessionExpired(cachedOffline)
          : true;

        if (await isOffline()) {
          if (!active) return;
          if (cachedOffline && !offlineExpired) {
            setUser({ ...cachedOffline, offline: true });
          } else {
            if (cachedOffline) await clearOfflineSession();
            setUser(null);
          }
          return;
        }

        const {
          data: { session },
          error: sessionError,
        } = await withTimeout(
          supabase.auth.getSession(),
          "Session restoration",
        );

        if (sessionError) throw sessionError;

        if (session?.user) {
          const verifiedUser = await getVerifiedUser(session);
          if (!active) return;

          if (verifiedUser) {
            await resetOfflineSessionTimer(verifiedUser);
            setUser({ ...verifiedUser, offline: false });
            return;
          }

          if (
            cachedOffline &&
            !offlineExpired &&
            cachedOffline.id === session.user.id
          ) {
            setUser({ ...cachedOffline, offline: true });
            return;
          }

          await clearOfflineSession();
          await supabase.auth.signOut().catch(() => {});
          setUser(null);
          return;
        }

        if (cachedOffline && !offlineExpired) {
          setUser({ ...cachedOffline, offline: true });
        } else {
          if (cachedOffline) await clearOfflineSession();
          setUser(null);
        }
      } catch (error) {
        console.warn("[Auth] Startup session check failed:", error);

        const cachedOffline = await readOfflineSession();
        const offlineExpired = cachedOffline
          ? await isOfflineSessionExpired(cachedOffline)
          : true;

        if (!active) return;

        if (cachedOffline && !offlineExpired) {
          setUser({ ...cachedOffline, offline: true });
        } else {
          if (cachedOffline) await clearOfflineSession();
          setUser(null);
        }
      } finally {
        if (active) setIsSessionRestored(true);
      }
    };

    if (!navigationState?.key) return undefined;
    restoreSession();
    return () => {
      active = false;
    };
  }, [navigationState?.key]);

  // 2. Listen for auth events (never drop offline users on transient null sessions).
  useEffect(() => {
    let active = true;

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;

      if (event === "SIGNED_OUT") {
        authCheckIdRef.current += 1;
        dismissAudio();
        clearOfflineSession().catch(() => {});
        setUser(null);
        return;
      }

      if (!session) return;

      if (
        event === "SIGNED_IN" ||
        event === "TOKEN_REFRESHED" ||
        event === "USER_UPDATED"
      ) {
        const checkId = ++authCheckIdRef.current;

        Promise.resolve().then(async () => {
          const verifiedUser = await getVerifiedUser(session);
          if (!active || checkId !== authCheckIdRef.current) return;

          if (verifiedUser) {
            await resetOfflineSessionTimer(verifiedUser);
            setUser({ ...verifiedUser, offline: false });
          }
        });
      }
    });

    return () => {
      active = false;
      subscription?.unsubscribe();
    };
  }, [dismissAudio]);

  // 3. Monitor DB approval/suspension for staff.
  useEffect(() => {
    if (!user?.id || user.role === "client") return;

    const channel = supabase
      .channel(`profile-status-${user.id}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "profiles",
          filter: `id=eq.${user.id}`,
        },
        (payload) => {
          const updated = payload.new;
          if (!updated) return;
          if (
            typeof updated.approved !== "boolean" ||
            typeof updated.suspended !== "boolean"
          ) {
            return;
          }
          setUser((currentUser) => {
            if (!currentUser) return currentUser;
            return {
              ...currentUser,
              ...updated,
              role: String(updated.role || currentUser.role).toLowerCase(),
            };
          });
        },
      )
      .subscribe((status, error) => {
        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          console.warn("[Auth] Profile status subscription issue:", error);
        }
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user?.id, user?.role]);

  // 4. Central navigation guard.
  useEffect(() => {
    if (!isSessionRestored || !navigationState?.key) return;
    if (isResetPasswordScreen) return;

    if (!user) {
      const isAllowedAuthScreen =
        currentGroup === "(auth)" && AUTH_ENTRY_SCREENS.includes(currentScreen);
      if (!isAllowedAuthScreen) {
        router.replace("/(auth)/landing");
      }
      return;
    }

    if (role === "client") {
      if (currentGroup !== "(client)") router.replace("/(client)");
      return;
    }

    if (
      typeof user.approved !== "boolean" ||
      typeof user.suspended !== "boolean"
    ) {
      router.replace("/(auth)/landing");
      return;
    }

    if (user.suspended === true) {
      if (currentScreen !== "suspendedScreen") {
        router.replace("/(auth)/suspendedScreen");
      }
      return;
    }

    if (user.approved === false) {
      if (currentScreen !== "pendingApproval") {
        router.replace("/(auth)/pendingApproval");
      }
      return;
    }

    const target = getRoleRoute(role);
    if (target === "/(auth)/landing") {
      router.replace(target);
      return;
    }

    const targetGroup = target.replace("/", "");
    if (currentGroup !== targetGroup) {
      router.replace(target);
    }
  }, [
    user,
    role,
    currentGroup,
    currentScreen,
    isResetPasswordScreen,
    isSessionRestored,
    navigationState?.key,
    router,
  ]);

  // 5. Login.
  const login = useCallback(async (email, role, profile = null) => {
    if (!profile?.id) {
      throw new Error("Your account profile could not be loaded.");
    }

    const normalizedRole = String(role || profile.role || "")
      .trim()
      .toLowerCase();

    if (!normalizedRole) {
      throw new Error("Your account has no assigned role.");
    }

    if (
      normalizedRole !== "client" &&
      (typeof profile.approved !== "boolean" ||
        typeof profile.suspended !== "boolean")
    ) {
      throw new Error("Your account status could not be verified.");
    }

    const nextUser = {
      ...profile,
      email: email || profile.email,
      role: normalizedRole,
      offline: false,
    };

    await saveOfflineSession(nextUser);
    setUser(nextUser);
    setIsSessionRestored(true);
  }, []);

  // 6. Logout + full cache cleanup.
  const logout = useCallback(async () => {
    const loggingOutUserId = user?.id;

    dismissAudio();
    setUser(null);

    await Promise.all([
      clearOfflineSession().catch(() => {}),
      loggingOutUserId
        ? clearAllWidgetCaches(loggingOutUserId).catch(() => {})
        : Promise.resolve(),
      loggingOutUserId
        ? clearProgramsStorage(loggingOutUserId).catch(() => {})
        : Promise.resolve(),
      Image.clearDiskCache().catch(() => {}),
    ]);

    try {
      if (loggingOutUserId) {
        try {
          await unregisterPushToken(loggingOutUserId);
        } catch (error) {
          console.warn(
            "[Auth] Push token cleanup failed during logout:",
            error,
          );
        }
      }

      try {
        await notifee.cancelAllNotifications();
      } catch (error) {
        console.warn("[Auth] Could not clear displayed notifications:", error);
      }

      const { error } = await supabase.auth.signOut();
      if (error) {
        console.error("[Auth] Supabase sign-out failed:", error);
        throw error;
      }
    } catch (error) {
      console.error("[Auth] Logout error:", error);
    }
  }, [dismissAudio, user?.id]);

  // 7. Enforce 3-day offline expiry and reset timer when back online.
  useEffect(() => {
    if (!isSessionRestored) return;
    let cancelled = false;

    const enforceExpiryOrSync = async () => {
      const record = await readOfflineSession();
      if (!record) return;

      if (await isOfflineSessionExpired(record)) {
        if (!cancelled) await logout();
        return;
      }

      await touchOfflineActivity();

      if (await isOffline()) return;

      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session?.access_token) return;

      const verified = await getVerifiedUser(session);
      if (cancelled || !verified) return;

      await resetOfflineSessionTimer(verified);
      if (mountedRef.current) {
        setUser((prev) =>
          prev ? { ...prev, ...verified, offline: false } : prev,
        );
      }
    };

    const appStateSub = AppState.addEventListener("change", (nextState) => {
      if (nextState === "active") enforceExpiryOrSync();
    });

    const intervalId = setInterval(enforceExpiryOrSync, 60 * 1000);

    return () => {
      cancelled = true;
      appStateSub.remove();
      clearInterval(intervalId);
    };
  }, [isSessionRestored, logout]);

  // 8. Manually refresh approval/suspension status.
  const checkStatus = useCallback(async () => {
    if (await isOffline()) {
      throw new Error(
        "You are offline. Connect to the internet to refresh account status.",
      );
    }

    const {
      data: { session },
      error: sessionError,
    } = await supabase.auth.getSession();

    if (sessionError) throw sessionError;

    if (!session?.user) {
      dismissAudio();
      await clearOfflineSession();
      setUser(null);
      return null;
    }

    const freshUser = await getVerifiedUser(session);
    if (!freshUser) {
      throw new Error(
        "We couldn't verify your account. Check your internet connection and try again.",
      );
    }

    await resetOfflineSessionTimer(freshUser);
    setUser({ ...freshUser, offline: false });
    return freshUser;
  }, [dismissAudio]);

  return (
    <>
      <StatusBar
        style={
          !isStartupDone || segments[0] === "(auth)" || isResourcesHub
            ? "light"
            : "dark"
        }
        translucent
      />

      <AuthContext.Provider value={{ user, login, logout, checkStatus }}>
        <NotificationsProvider userId={user?.id}>
          <CallProvider userId={user?.id}>
            <IncomingCallProvider
              userId={user?.id}
              role={user?.role?.toLowerCase()}
            >
              <View style={{ flex: 1, backgroundColor: PRELOADER_BACKGROUND }}>
                <Slot />

                <StatusBarGuard
                  show={segments[0] !== "(auth)" && isStartupDone}
                  isResourcesHub={isResourcesHub}
                />

                <MiniCallBar />
                <CallModal />

                {!isStartupDone && (
                  <Preloader
                    isReady={isAppReady}
                    onFinish={() => setIsStartupDone(true)}
                  />
                )}
              </View>
            </IncomingCallProvider>
          </CallProvider>
        </NotificationsProvider>
      </AuthContext.Provider>
    </>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AudioPlayerProvider>
        <RootLayoutShell />
      </AudioPlayerProvider>
    </SafeAreaProvider>
  );
}
