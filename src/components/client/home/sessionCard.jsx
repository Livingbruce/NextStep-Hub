import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import {
  Alert,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from "react-native";
import Animated, {
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import {
  DASHBOARD_SCOPES,
  getCachedSliceSync,
  readCachedSliceAsync,
  subscribeDashboardScope,
  syncSessionSlice,
} from "../../../../libs/dashboardSync";
import { isOffline } from "../../../../libs/network";
import Skeleton from "./Skeleton";

const PALETTE = {
  mainBg: "#F7F8FA",
  cardBg: "#FBF9F6",
  support: "#2D264B",
  mutedText: "#5A5475",
  accent: "#2E7D6B",
  accentSoft: "#E5F2EE",
  badgeBg: "rgba(45, 38, 75, 0.06)",
  border: "#E6E2DA",
  disabledBg: "#CBD5E1",
};

function truncateWithDots(text, maxChars) {
  const str = String(text || "").trim();
  if (!str) return "";
  if (str.length <= maxChars) return str;
  const sliceLen = Math.max(1, maxChars - 4);
  return `${str.slice(0, sliceLen).trimEnd()}....`;
}

function isSessionActiveNow(startIso, endIso, status, nowMs) {
  if (status === "pending_payment") return false;

  const startMs = startIso ? new Date(startIso).getTime() : NaN;

  if (Number.isNaN(startMs) || nowMs < startMs) {
    return false;
  }

  if (endIso) {
    const endMs = new Date(endIso).getTime();
    if (!Number.isNaN(endMs) && nowMs > endMs) {
      return false;
    }
  }

  return true;
}

function SessionCardSkeleton({ isCompact, leftColWidth, avatarSize }) {
  return (
    <View style={[styles.card, isCompact && styles.cardCompact]}>
      <View style={[styles.leftColumn, { width: leftColWidth }]}>
        <Skeleton
          width={avatarSize}
          height={avatarSize}
          radius={avatarSize / 2}
          style={{ marginBottom: 6 }}
        />

        <Skeleton
          width={56}
          height={12}
          radius={6}
          style={{ marginBottom: 4 }}
        />

        <Skeleton width={44} height={10} radius={5} />
      </View>

      <View
        style={[styles.rightColumn, isCompact && styles.rightColumnCompact]}
      >
        <View style={styles.topRow}>
          <Skeleton width={64} height={18} radius={6} />
          <Skeleton width={88} height={18} radius={6} />
        </View>

        <Skeleton width="82%" height={14} radius={6} />
        <Skeleton width="95%" height={13} radius={6} />
        <Skeleton width="68%" height={13} radius={6} />

        <View style={styles.actionRow}>
          <Skeleton width={104} height={30} radius={10} />
        </View>
      </View>
    </View>
  );
}

export default function SessionCard(props) {
  return (
    <SessionCardContent key={props.userId || "no-session-user"} {...props} />
  );
}

function SessionCardContent({
  userId = null,
  offline = false,
  session = null,
  index = 0,
  onPress = null,
  onJoin = () => {},
  onBookPress = null,
  animatedStyle,
}) {
  const router = useRouter();
  const { width } = useWindowDimensions();

  const initialSlice = getCachedSliceSync(
    DASHBOARD_SCOPES.SESSION,
    userId,
    null,
  );

  const [cardData, setCardData] = useState(initialSlice.data);

  const [isNetworkOffline, setIsNetworkOffline] = useState(false);

  const isOfflineState = Boolean(offline || isNetworkOffline);

  const [loading, setLoading] = useState(
    Boolean(userId && !initialSlice.data && !session),
  );

  const [nowMs, setNowMs] = useState(() => Date.now());

  const activeData = cardData ?? session;
  const avatarUri =
    typeof activeData?.counselorAvatar === "string"
      ? activeData.counselorAvatar.trim()
      : "";

  const avatarKey = `${avatarUri}|${isOfflineState ? "1" : "0"}`;
  const [failedAvatarKey, setFailedAvatarKey] = useState(null);
  const avatarError = Boolean(avatarUri) && failedAvatarKey === avatarKey;

  const isCompact = width < 375;
  const leftColWidth = isCompact ? 88 : Math.min(115, Math.round(width * 0.26));
  const avatarSize = isCompact ? 54 : 62;

  const press = useSharedValue(1);

  const pressAnim = useAnimatedStyle(() => ({
    transform: [{ scale: press.get() }],
  }));

  useEffect(() => {
    const timer = setInterval(() => {
      setNowMs(Date.now());
    }, 30000);

    return () => clearInterval(timer);
  }, []);

  const loadSession = useCallback(async () => {
    if (!userId) {
      setCardData(session ?? null);
      setLoading(false);
      return;
    }

    try {
      const cached = await readCachedSliceAsync(
        DASHBOARD_SCOPES.SESSION,
        userId,
        null,
      );

      if (cached.data !== undefined) {
        setCardData(cached.data);
        setLoading(false);
      } else {
        setLoading(true);
      }

      const nowOffline = await isOffline();

      setIsNetworkOffline(Boolean(nowOffline));

      const result = await syncSessionSlice(userId);

      setCardData(result?.data ?? null);
      setNowMs(Date.now());
    } catch (err) {
      console.error("SessionCard load error:", err);
    } finally {
      setLoading(false);
    }
  }, [userId, session]);

  useFocusEffect(
    useCallback(() => {
      let active = true;

      const refresh = async () => {
        if (!active) return;

        await loadSession();
      };

      refresh();

      return () => {
        active = false;
      };
    }, [loadSession]),
  );

  useEffect(() => {
    if (!userId) return;

    const unsubscribe = subscribeDashboardScope(
      DASHBOARD_SCOPES.SESSION,
      (payload) => {
        if (payload.userId && payload.userId !== userId) {
          return;
        }

        setCardData(payload.data ?? null);

        setNowMs(Date.now());

        setLoading(false);
      },
    );

    return unsubscribe;
  }, [userId]);

  if (loading && !activeData) {
    return (
      <SessionCardSkeleton
        isCompact={isCompact}
        leftColWidth={leftColWidth}
        avatarSize={avatarSize}
      />
    );
  }

  if (!activeData) {
    return (
      <View style={styles.emptyCard}>
        <View style={styles.emptyIconBadge}>
          <Ionicons name="calendar-outline" size={20} color={PALETTE.accent} />
        </View>

        <Text style={styles.emptyTitle}>No upcoming session</Text>

        <Text style={styles.emptySubtitle}>
          You don&apos;t have a session scheduled right now.
        </Text>

        <TouchableOpacity
          style={styles.emptyActionBtn}
          onPress={() => {
            if (onBookPress) {
              onBookPress();
            } else {
              router.push("/appointment");
            }
          }}
          activeOpacity={0.85}
          accessibilityRole="button"
        >
          <Ionicons name="add" size={16} color="#FFFFFF" />

          <Text style={styles.emptyActionBtnText}>Book Appointment</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const isVideo = Boolean(activeData.isVirtual);

  const isSessionLive = isSessionActiveNow(
    activeData.startTime || activeData.dateTime,
    activeData.endTime,
    activeData.status,
    nowMs,
  );
  const canJoin = isSessionLive && !isOfflineState;

  const scheduleLabel =
    activeData.date && activeData.time
      ? `${activeData.date} · ${activeData.time}`
      : activeData.schedule || activeData.date || activeData.time || "";

  const hasRemoteUri = Boolean(avatarUri) && !avatarError;

  const counselorFullName =
    activeData.counselorFullName || activeData.counselorName || "Counselor";

  const firstNameLabel = truncateWithDots(
    activeData.counselorFirstName || String(counselorFullName).split(/\s+/)[0],
    isCompact ? 9 : 11,
  );

  const apptIdLabel = truncateWithDots(
    `#${String(activeData.appointmentId || activeData.id || "")}`,
    isCompact ? 9 : 11,
  );

  const normalizedSession = {
    id: activeData.appointmentId || activeData.id,
    counselorId: activeData.counselorId || activeData.raw?.counselor_id || null,
    counselorName: counselorFullName,
    counselorRole: activeData.counselorRole || "Licensed Counselor",
    counselorAvatar: activeData.counselorAvatar || null,
    initials: activeData.initials || "C",
    rating: activeData.rating || null,
    reviewCount: activeData.reviewCount || null,
    variant: "upcoming",
    statusLabel: "Upcoming",
    statusDetail: activeData.status || "Scheduled",
    mode: isVideo ? "video" : "audio",
    isVirtual: isVideo,
    modeLabel: activeData.means || (isVideo ? "Video Call" : "Voice Call"),
    consultationType: activeData.type || "Counseling Session",
    scheduleLabel,
    fullDateTime: scheduleLabel,
    notes: activeData.reason || "",
    amountPaid: activeData.amountPaid || null,
    raw: activeData.raw || {
      id: activeData.appointmentId || activeData.id,
      counselor_id: activeData.counselorId || null,
      scheduled_start_time: activeData.startTime || activeData.dateTime,
      scheduled_end_time: activeData.endTime,
    },
  };

  return (
    <Animated.View
      entering={FadeInDown.delay(index * 70).duration(450)}
      style={[pressAnim, animatedStyle]}
    >
      <TouchableOpacity
        style={[styles.card, isCompact && styles.cardCompact]}
        activeOpacity={0.9}
        onPress={() => {
          if (typeof onPress === "function") {
            onPress(normalizedSession);
          }
        }}
        accessibilityRole="button"
        accessibilityLabel="View upcoming session details"
      >
        {/* COUNSELOR PROFILE */}

        <View style={[styles.leftColumn, { width: leftColWidth }]}>
          <View
            style={[
              styles.avatarContainer,
              {
                width: avatarSize,
                height: avatarSize,
                borderRadius: avatarSize / 2,
              },
            ]}
          >
            {hasRemoteUri ? (
              <Image
                source={{ uri: avatarUri }}
                style={[
                  styles.avatar,
                  {
                    borderRadius: (avatarSize - 6) / 2,
                  },
                ]}
                contentFit="cover"
                cachePolicy="disk"
                onError={() => {
                  setFailedAvatarKey(avatarKey);
                }}
              />
            ) : (
              <View
                style={[
                  styles.initialsCircle,
                  {
                    borderRadius: (avatarSize - 6) / 2,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.initialsText,
                    {
                      fontSize: isCompact ? 16 : 18,
                    },
                  ]}
                  numberOfLines={1}
                >
                  {activeData.initials || "C"}
                </Text>
              </View>
            )}
          </View>

          <Text style={styles.counselorName} numberOfLines={1}>
            {firstNameLabel}
          </Text>

          {activeData.appointmentId || activeData.id ? (
            <Text style={styles.appointmentId} numberOfLines={1}>
              {apptIdLabel}
            </Text>
          ) : null}
        </View>

        {/* SESSION DETAILS */}

        <View
          style={[styles.rightColumn, isCompact && styles.rightColumnCompact]}
        >
          <View style={styles.topRow}>
            <View style={styles.upcomingPill}>
              <Text style={styles.upcomingText}>UPCOMING</Text>
            </View>

            <View style={styles.meansBadge}>
              <Ionicons
                name={isVideo ? "videocam-outline" : "call-outline"}
                size={12}
                color={PALETTE.support}
              />

              <Text style={styles.meansText} numberOfLines={1}>
                {activeData.means}
              </Text>
            </View>
          </View>

          {!!scheduleLabel && (
            <View style={styles.dateTimeRow}>
              <Ionicons
                name="calendar-outline"
                size={13}
                color={PALETTE.support}
              />

              <Text style={styles.dateTimeText} numberOfLines={1}>
                {scheduleLabel}
              </Text>
            </View>
          )}

          {!!activeData.reason && (
            <Text style={styles.reasonText} numberOfLines={2}>
              <Text style={styles.reasonLabel}>Reason:</Text>

              {activeData.reason}
            </Text>
          )}

          {/* JOIN SESSION */}

          <View style={styles.actionRow}>
            <TouchableOpacity
              style={[styles.joinButton, !canJoin && styles.joinButtonDisabled]}
              disabled={!canJoin}
              onPressIn={() => {
                if (!canJoin) return;

                press.set(withSpring(0.97));
              }}
              onPressOut={() => {
                press.set(withSpring(1));
              }}
              onPress={async () => {
                if (!canJoin) return;

                try {
                  const networkOffline = await isOffline();

                  if (offline || networkOffline) {
                    if (networkOffline) {
                      setIsNetworkOffline(true);
                    }

                    Alert.alert(
                      "You're offline",
                      "Reconnect to join your session.",
                    );

                    return;
                  }

                  onJoin(activeData);
                } catch (error) {
                  console.error("Session join network check failed:", error);

                  Alert.alert(
                    "Connection error",
                    "Unable to verify your network connection. Please try again.",
                  );
                }
              }}
              activeOpacity={0.85}
              accessibilityRole="button"
              accessibilityState={{
                disabled: !canJoin,
              }}
            >
              <Ionicons
                name={
                  isOfflineState
                    ? "cloud-offline-outline"
                    : isVideo
                      ? "videocam"
                      : "call"
                }
                size={13}
                color="#FFFFFF"
              />

              <Text style={styles.joinButtonText}>
                {isOfflineState ? "Offline" : "Join Session"}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    width: "100%",
    backgroundColor: PALETTE.cardBg,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: PALETTE.border,
    padding: 13,
    shadowColor: PALETTE.support,
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.03,
    shadowRadius: 4,
    elevation: 1,
  },

  cardCompact: {
    padding: 10,
  },

  leftColumn: {
    alignItems: "center",
    justifyContent: "center",
    borderRightWidth: 1,
    borderRightColor: "rgba(45, 38, 75, 0.08)",
    paddingRight: 10,
  },

  avatarContainer: {
    borderWidth: 2,
    borderColor: PALETTE.accent,
    padding: 2,
    backgroundColor: "#FFFFFF",
    marginBottom: 6,
  },

  avatar: {
    width: "100%",
    height: "100%",
  },

  initialsCircle: {
    flex: 1,
    backgroundColor: PALETTE.accentSoft,
    alignItems: "center",
    justifyContent: "center",
  },

  initialsText: {
    fontWeight: "800",
    color: PALETTE.accent,
    letterSpacing: 0.5,
  },

  counselorName: {
    width: "100%",
    fontSize: 12.5,
    fontWeight: "700",
    color: PALETTE.support,
    textAlign: "center",
    lineHeight: 16,
    marginBottom: 2,
  },

  appointmentId: {
    width: "100%",
    fontSize: 10,
    fontWeight: "600",
    color: PALETTE.mutedText,
    textAlign: "center",
  },

  rightColumn: {
    flex: 1,
    paddingLeft: 12,
    justifyContent: "space-between",
    gap: 6,
  },

  rightColumnCompact: {
    paddingLeft: 9,
  },

  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 6,
  },

  upcomingPill: {
    backgroundColor: PALETTE.accentSoft,
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: 6,
    flexShrink: 0,
  },

  upcomingText: {
    fontSize: 9,
    fontWeight: "800",
    color: PALETTE.accent,
    letterSpacing: 0.4,
  },

  meansBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: PALETTE.badgeBg,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
    gap: 4,
    flexShrink: 1,
  },

  meansText: {
    fontSize: 10.5,
    fontWeight: "600",
    color: PALETTE.support,
  },

  dateTimeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },

  dateTimeText: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: "700",
    color: PALETTE.support,
  },

  reasonText: {
    fontSize: 12,
    fontWeight: "500",
    color: PALETTE.mutedText,
    lineHeight: 16,
  },

  reasonLabel: {
    fontWeight: "700",
    color: PALETTE.support,
  },

  actionRow: {
    flexDirection: "row",
    justifyContent: "flex-end",
    marginTop: 2,
  },

  joinButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: PALETTE.accent,
    paddingHorizontal: 13,
    paddingVertical: 6.5,
    borderRadius: 10,
    gap: 5,
  },

  joinButtonDisabled: {
    backgroundColor: PALETTE.disabledBg,
    opacity: 0.75,
  },

  joinButtonText: {
    color: "#FFFFFF",
    fontSize: 12.5,
    fontWeight: "700",
  },

  emptyCard: {
    width: "100%",
    backgroundColor: PALETTE.cardBg,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: PALETTE.border,
    padding: 16,
    alignItems: "flex-start",
    gap: 6,
  },

  emptyIconBadge: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: PALETTE.accentSoft,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 2,
  },

  emptyTitle: {
    fontSize: 14.5,
    fontWeight: "700",
    color: PALETTE.support,
  },

  emptySubtitle: {
    fontSize: 12.5,
    fontWeight: "400",
    color: PALETTE.mutedText,
    lineHeight: 17.5,
  },

  emptyActionBtn: {
    marginTop: 6,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: PALETTE.accent,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
  },

  emptyActionBtnText: {
    color: "#FFFFFF",
    fontSize: 12.5,
    fontWeight: "700",
  },
});
