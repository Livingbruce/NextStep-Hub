import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import {
  Image,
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
import { supabase } from "../../../../libs/supabase";
import {
  getMemoryCache,
  readWidgetCache,
  writeWidgetCache,
} from "../../../../libs/widgetCache";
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

const CACHE_SCOPE = "session_card";

const ACTIVE_STATUSES = [
  "pending_payment",
  "scheduled",
  "rescheduled",
  "rescheduled_requested",
];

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

function formatReason(apt) {
  const list = Array.isArray(apt?.reasons)
    ? apt.reasons.filter((r) => r && r !== "Other")
    : [];
  if (apt?.other_reason?.trim()) {
    list.push(apt.other_reason.trim());
  }
  if (list.length > 0) return list.join(", ");
  if (apt?.session_goals?.trim()) return apt.session_goals.trim();
  return "1-on-1 Guidance & Counseling";
}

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

  if (first && last) {
    return `${first[0]}${last[0]}`.toUpperCase();
  }

  const parts = (profile?.full_name || "")
    .replace(/^(dr\.?|mr\.?|mrs\.?|ms\.?|prof\.?)\s+/i, "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }
  if (parts.length === 1) {
    return parts[0][0].toUpperCase();
  }
  return "C";
}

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
  if (Number.isNaN(startMs)) return false;

  const hasStarted = nowMs >= startMs;
  if (!hasStarted) return false;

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

export default function SessionCard({
  userId = null,
  session = null,
  index = 0,
  onJoin = () => {},
  animatedStyle,
}) {
  const { width } = useWindowDimensions();
  const initialMem = getMemoryCache(CACHE_SCOPE, userId);

  const [cardData, setCardData] = useState(initialMem);
  const [loading, setLoading] = useState(!initialMem && !session);
  const [avatarError, setAvatarError] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());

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
    try {
      const {
        data: { session: authSession },
        error: authError,
      } = await supabase.auth.getSession();

      const activeUid = userId || authSession?.user?.id || null;
      if (authError || !authSession?.access_token || !activeUid) {
        setCardData(null);
        setLoading(false);
        return;
      }

      const cached = await readWidgetCache(CACHE_SCOPE, activeUid);
      if (cached) {
        setCardData(cached);
        setLoading(false);
      } else {
        setLoading(true);
      }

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
        .eq("client_id", activeUid)
        .in("status", ACTIVE_STATUSES)
        .order("scheduled_start_time", { ascending: true })
        .limit(1)
        .maybeSingle();

      if (aptError) {
        console.error("SessionCard load error:", aptError);
        return;
      }

      if (!apt) {
        setCardData(null);
        await writeWidgetCache(CACHE_SCOPE, activeUid, null);
        return;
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
        counselorAvatar: counselorProfile?.avatar_url || null,
        initials,
        startTime: apt.scheduled_start_time || null,
        endTime: apt.scheduled_end_time || null,
        date: formatSessionDate(apt.scheduled_start_time),
        time: formatSessionTime(
          apt.scheduled_start_time,
          apt.scheduled_end_time,
        ),
        means: isPhone ? "Phone Call" : "Virtual Video Call",
        isVirtual: !isPhone,
        reason: formatReason(apt),
        type: apt.counseling_type,
        mode: apt.session_mode,
        status: apt.status,
        link: apt.session_link,
      };

      setCardData(nextCard);
      await writeWidgetCache(CACHE_SCOPE, activeUid, nextCard);
      setNowMs(Date.now());
      setAvatarError(false);
    } catch (err) {
      console.error("SessionCard load error:", err);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    loadSession();
  }, [loadSession]);

  useFocusEffect(
    useCallback(() => {
      loadSession();
    }, [loadSession]),
  );

  const activeData = cardData ?? session;

  if (loading && !activeData) {
    return (
      <SessionCardSkeleton
        isCompact={isCompact}
        leftColWidth={leftColWidth}
        avatarSize={avatarSize}
      />
    );
  }

  if (!activeData) return null;

  const isVideo = Boolean(activeData.isVirtual);
  const canJoin = isSessionActiveNow(
    activeData.startTime || activeData.dateTime,
    activeData.endTime,
    activeData.status,
    nowMs,
  );

  const scheduleLabel =
    activeData.date && activeData.time
      ? `${activeData.date} · ${activeData.time}`
      : activeData.schedule || activeData.date || activeData.time || "";

  const hasRemoteUri =
    typeof activeData.counselorAvatar === "string" &&
    activeData.counselorAvatar.trim().length > 0 &&
    !avatarError;

  const firstNameLabel = truncateWithDots(
    activeData.counselorFirstName ||
      String(activeData.counselorName || "Counselor").split(/\s+/)[0],
    isCompact ? 9 : 11,
  );

  const apptIdLabel = truncateWithDots(
    `#${String(activeData.appointmentId || activeData.id || "")}`,
    isCompact ? 9 : 11,
  );

  return (
    <Animated.View
      entering={FadeInDown.delay(index * 70).duration(450)}
      style={[pressAnim, animatedStyle]}
    >
      <View style={[styles.card, isCompact && styles.cardCompact]}>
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
                source={{ uri: activeData.counselorAvatar }}
                style={[styles.avatar, { borderRadius: (avatarSize - 6) / 2 }]}
                resizeMode="cover"
                onError={() => setAvatarError(true)}
              />
            ) : (
              <View
                style={[
                  styles.initialsCircle,
                  { borderRadius: (avatarSize - 6) / 2 },
                ]}
              >
                <Text
                  style={[
                    styles.initialsText,
                    { fontSize: isCompact ? 16 : 18 },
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
              <Text style={styles.reasonLabel}>Reason: </Text>
              {activeData.reason}
            </Text>
          )}

          <View style={styles.actionRow}>
            <TouchableOpacity
              style={[styles.joinButton, !canJoin && styles.joinButtonDisabled]}
              disabled={!canJoin}
              onPressIn={() => {
                if (!canJoin) return;
                press.value = withSpring(0.97);
              }}
              onPressOut={() => {
                press.value = withSpring(1);
              }}
              onPress={() => {
                if (!canJoin) return;
                onJoin(activeData);
              }}
              activeOpacity={0.85}
              accessibilityState={{ disabled: !canJoin }}
            >
              <Ionicons
                name={isVideo ? "videocam" : "call"}
                size={13}
                color="#FFFFFF"
              />
              <Text style={styles.joinButtonText}>Join Session</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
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
    shadowOffset: { width: 0, height: 2 },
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
});
