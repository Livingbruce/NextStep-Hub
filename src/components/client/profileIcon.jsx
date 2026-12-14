import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Image,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { supabase } from "../../../libs/supabase";
import * as widgetCache from "../../../libs/widgetCache";
import { useAuth } from "../../app/_layout";
import Skeleton from "./home/Skeleton";

const PALETTE = {
  cardBg: "#FBF9F6",
  support: "#2D264B",
  mutedText: "#5A5475",
  accent: "#2E7D6B",
  accentSoft: "#E5F2EE",
  border: "#E6E2DA",
  danger: "#DC2626",
  dangerSoft: "#FEF2F2",
};

const CACHE_SCOPE = "profile_icon";

const getMem =
  typeof widgetCache.getMemoryCache === "function"
    ? widgetCache.getMemoryCache
    : () => null;
const readCache =
  typeof widgetCache.readWidgetCache === "function"
    ? widgetCache.readWidgetCache
    : async () => null;
const writeCache =
  typeof widgetCache.writeWidgetCache === "function"
    ? widgetCache.writeWidgetCache
    : async () => {};
const clearAllCaches =
  typeof widgetCache.clearAllWidgetCaches === "function"
    ? widgetCache.clearAllWidgetCaches
    : null;

function getTimeGreeting(date = new Date()) {
  const hour = date.getHours();
  if (hour < 12) return "Good morning,";
  if (hour < 17) return "Good afternoon,";
  return "Good evening,";
}

function formatFirstAndLastName(profile, fallbackName = "Client") {
  const first = (profile?.first_name || "").trim();
  const last = (profile?.surname || "").trim();

  if (first && last) {
    return `${first} ${last}`;
  }

  const raw = (
    first ||
    last ||
    profile?.full_name ||
    fallbackName ||
    ""
  ).trim();
  const parts = raw.split(/\s+/).filter(Boolean);

  if (parts.length >= 2) {
    return `${parts[0]} ${parts[parts.length - 1]}`;
  }
  return parts[0] || "Client";
}

function getFirstAndLastInitials(displayName) {
  const parts = (displayName || "").trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }
  if (parts.length === 1) {
    return parts[0][0].toUpperCase();
  }
  return "C";
}

function ProfileIconSkeleton() {
  return (
    <View style={styles.wrapper}>
      <View style={styles.profileGroup}>
        <Skeleton width={46} height={46} radius={23} />
        <View style={styles.nameBlock}>
          <Skeleton
            width={74}
            height={12}
            radius={6}
            style={{ marginBottom: 5 }}
          />
          <Skeleton width={118} height={16} radius={7} />
        </View>
      </View>
    </View>
  );
}

export default function ProfileIcon({
  userId = null,
  fallbackName = "Client",
  onProfilePress = () => {},
  onSettingsPress = () => {},
  onLogoutPress = null,
}) {
  const { user, logout } = useAuth();
  const effectiveUid = userId || user?.id || null;
  const initialMem = getMem(CACHE_SCOPE, effectiveUid);

  const [menuOpen, setMenuOpen] = useState(false);
  const [imgError, setImgError] = useState(false);
  const [loading, setLoading] = useState(!initialMem);
  const [displayName, setDisplayName] = useState(
    initialMem?.displayName || formatFirstAndLastName(null, fallbackName),
  );
  const [avatarUrl, setAvatarUrl] = useState(initialMem?.avatarUrl || null);

  const greeting = useMemo(() => getTimeGreeting(), []);
  const initials = useMemo(
    () => getFirstAndLastInitials(displayName),
    [displayName],
  );

  const loadUserProfile = useCallback(async () => {
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      const activeUserId = userId || user?.id || session?.user?.id || null;
      if (!activeUserId) {
        setDisplayName(formatFirstAndLastName(null, fallbackName));
        setAvatarUrl(null);
        setLoading(false);
        return;
      }

      const cached = await readCache(CACHE_SCOPE, activeUserId);
      if (cached) {
        setDisplayName(
          cached.displayName || formatFirstAndLastName(null, fallbackName),
        );
        setAvatarUrl(cached.avatarUrl || null);
        setLoading(false);
      } else {
        setLoading(true);
      }

      if (!session?.access_token) {
        setLoading(false);
        return;
      }

      const { data, error } = await supabase
        .from("profiles")
        .select("first_name, surname, full_name, avatar_url")
        .eq("id", activeUserId)
        .maybeSingle();

      if (error || !data) {
        const fallback = formatFirstAndLastName(null, fallbackName);
        setDisplayName(fallback);
        setAvatarUrl(null);
        await writeCache(CACHE_SCOPE, activeUserId, {
          displayName: fallback,
          avatarUrl: null,
        });
        return;
      }

      const nextName = formatFirstAndLastName(data, fallbackName);
      const nextAvatar = data.avatar_url || null;

      setDisplayName(nextName);
      setAvatarUrl(nextAvatar);
      await writeCache(CACHE_SCOPE, activeUserId, {
        displayName: nextName,
        avatarUrl: nextAvatar,
      });
      setImgError(false);
    } catch {
      setDisplayName(formatFirstAndLastName(null, fallbackName));
      setAvatarUrl(null);
    } finally {
      setLoading(false);
    }
  }, [userId, user?.id, fallbackName]);

  useEffect(() => {
    loadUserProfile();
  }, [loadUserProfile]);

  useFocusEffect(
    useCallback(() => {
      loadUserProfile();
    }, [loadUserProfile]),
  );

  if (loading && !initialMem) {
    return <ProfileIconSkeleton />;
  }

  const hasValidImage =
    typeof avatarUrl === "string" && avatarUrl.trim().length > 0 && !imgError;

  const handleOption = (callback) => {
    setMenuOpen(false);
    callback?.();
  };

  const handleLogout = async () => {
    setMenuOpen(false);
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      const targetUid = userId || user?.id || session?.user?.id || null;

      if (clearAllCaches) {
        await clearAllCaches(targetUid);
      }

      setDisplayName(formatFirstAndLastName(null, fallbackName));
      setAvatarUrl(null);

      if (typeof onLogoutPress === "function") {
        await onLogoutPress();
      } else if (typeof logout === "function") {
        await logout();
      }
    } catch (err) {
      console.error("ProfileIcon logout error:", err);
    }
  };

  return (
    <View style={styles.wrapper}>
      <View style={styles.profileGroup}>
        <TouchableOpacity
          style={styles.avatarCircle}
          onPress={() => setMenuOpen((prev) => !prev)}
          activeOpacity={0.8}
          accessibilityRole="button"
          accessibilityLabel="Open account menu"
        >
          {hasValidImage ? (
            <Image
              source={{ uri: avatarUrl }}
              style={styles.avatarImage}
              resizeMode="cover"
              onError={() => setImgError(true)}
            />
          ) : (
            <Text style={styles.initialsText}>{initials}</Text>
          )}
        </TouchableOpacity>

        <View style={styles.nameBlock}>
          <Text style={styles.greetingLabel}>{greeting}</Text>
          <Text style={styles.userName} numberOfLines={1}>
            {displayName}
          </Text>
        </View>
      </View>

      <Modal
        visible={menuOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setMenuOpen(false)}
      >
        <Pressable style={styles.backdrop} onPress={() => setMenuOpen(false)}>
          <View style={styles.dropdownPositioner} pointerEvents="box-none">
            <Pressable style={styles.dropdownCard} onPress={() => {}}>
              <TouchableOpacity
                style={styles.menuItem}
                onPress={() => handleOption(onProfilePress)}
                activeOpacity={0.75}
              >
                <View style={styles.menuIconBox}>
                  <Ionicons
                    name="person-outline"
                    size={16}
                    color={PALETTE.support}
                  />
                </View>
                <Text style={styles.menuText}>Profile</Text>
              </TouchableOpacity>

              <View style={styles.divider} />

              <TouchableOpacity
                style={styles.menuItem}
                onPress={() => handleOption(onSettingsPress)}
                activeOpacity={0.75}
              >
                <View style={styles.menuIconBox}>
                  <Ionicons
                    name="settings-outline"
                    size={16}
                    color={PALETTE.support}
                  />
                </View>
                <Text style={styles.menuText}>Settings</Text>
              </TouchableOpacity>

              <View style={styles.divider} />

              <TouchableOpacity
                style={styles.menuItem}
                onPress={handleLogout}
                activeOpacity={0.75}
              >
                <View style={[styles.menuIconBox, styles.dangerIconBox]}>
                  <Ionicons
                    name="log-out-outline"
                    size={16}
                    color={PALETTE.danger}
                  />
                </View>
                <Text style={[styles.menuText, styles.dangerText]}>Logout</Text>
              </TouchableOpacity>
            </Pressable>
          </View>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
    paddingRight: 10,
  },
  profileGroup: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  avatarCircle: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: PALETTE.accentSoft,
    borderWidth: 1.2,
    borderColor: PALETTE.accent,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  avatarImage: {
    width: "100%",
    height: "100%",
  },
  initialsText: {
    fontSize: 15.5,
    fontWeight: "800",
    color: PALETTE.accent,
    letterSpacing: 0.4,
  },
  nameBlock: {
    flex: 1,
  },
  greetingLabel: {
    fontSize: 12,
    fontWeight: "500",
    color: PALETTE.mutedText,
    lineHeight: 16,
  },
  userName: {
    fontSize: 16,
    fontWeight: "700",
    color: PALETTE.support,
    lineHeight: 21,
  },
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(15, 21, 34, 0.14)",
  },
  dropdownPositioner: {
    width: "100%",
    maxWidth: 680,
    alignSelf: "center",
    paddingHorizontal: 16,
    paddingTop: 72,
  },
  dropdownCard: {
    width: 184,
    backgroundColor: PALETTE.cardBg,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: PALETTE.border,
    paddingVertical: 6,
    shadowColor: PALETTE.support,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 14,
    elevation: 6,
  },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  menuIconBox: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: "rgba(45, 38, 75, 0.06)",
    alignItems: "center",
    justifyContent: "center",
  },
  dangerIconBox: {
    backgroundColor: PALETTE.dangerSoft,
  },
  menuText: {
    fontSize: 13.5,
    fontWeight: "600",
    color: PALETTE.support,
  },
  dangerText: {
    color: PALETTE.danger,
  },
  divider: {
    height: 1,
    backgroundColor: "rgba(230, 226, 218, 0.7)",
    marginHorizontal: 10,
  },
});
