import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import {
  Alert,
  FlatList,
  Linking,
  Pressable,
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
  syncProgramsSlice,
} from "../../../../libs/dashboardSync";

import { isOffline } from "../../../../libs/network";
import useJoinSession from "../../call/useJoinSession";
import Skeleton from "./Skeleton";
import { formatWhen } from "./time";

const PALETTE = {
  cardBg: "#FBFAF8",
  support: "#202A40",
  mutedText: "#555E70",
  accent: "#2E806D",
  accentSoft: "#E5F2EE",
  border: "#E6E2DA",
};

const CARD_GAP = 10;
const PEEK_WIDTH = 22;

const LOCATION = {
  virtual: {
    icon: "videocam-outline",
    label: "Virtual",
    action: "Join meeting",
    actionIcon: "videocam",
    color: "#2E806D",
  },
  audio: {
    icon: "call-outline",
    label: "Audio",
    action: "Join call",
    actionIcon: "call",
    color: "#2E806D",
  },
  phone: {
    icon: "call-outline",
    label: "Audio",
    action: "Join call",
    actionIcon: "call",
    color: "#2E806D",
  },
  physical: {
    icon: "location-outline",
    label: "In person",
    action: "View venue",
    actionIcon: "location",
    color: "#2E806D",
  },
  in_app_video: {
    icon: "videocam-outline",
    label: "Virtual",
    action: "Join session",
    actionIcon: "videocam",
    color: "#2E806D",
  },
  in_app_audio: {
    icon: "call-outline",
    label: "Audio",
    action: "Join session",
    actionIcon: "call",
    color: "#2E806D",
  },
};

function getSessionAvailability(program, nowMs) {
  const startMs = program?.starts_at
    ? new Date(program.starts_at).getTime()
    : NaN;

  const isBeforeStartTime = !Number.isNaN(startMs) && startMs > nowMs;

  const isInAppSession =
    program?.location_type === "in_app_video" ||
    program?.location_type === "in_app_audio";

  const isStarted =
    program?.call_status === "live" || program?.call_status === "active";

  const isJoinBlocked = isInAppSession
    ? isBeforeStartTime || !isStarted
    : isBeforeStartTime;

  let blockedLabel = null;

  if (isBeforeStartTime) {
    blockedLabel = "Not time yet";
  } else if (isInAppSession && !isStarted) {
    blockedLabel = "Not started";
  }

  return { isJoinBlocked, blockedLabel };
}

function getProgramDaysCount(program) {
  if (!program) return 1;

  if (typeof program.total_days === "number" && program.total_days > 0) {
    return program.total_days;
  }

  if (Array.isArray(program.schedule) && program.schedule.length > 0) {
    return program.schedule.length;
  }

  if (program.starts_at && program.ends_at) {
    const start = new Date(program.starts_at);
    const end = new Date(program.ends_at);

    if (!Number.isNaN(start.getTime()) && !Number.isNaN(end.getTime())) {
      const diffDays = Math.ceil((end - start) / (1000 * 60 * 60 * 24));

      if (diffDays > 1) return diffDays;
    }
  }

  return 1;
}

function formatClockTime(value) {
  if (!value) return "";

  const d = new Date(value);

  if (Number.isNaN(d.getTime())) return "";

  return d.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

function formatDateLabel(value) {
  if (!value) return "";

  const d = new Date(value);

  if (Number.isNaN(d.getTime())) {
    return String(value);
  }

  return d.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

function formatTimeRange(startsAt, endsAt) {
  const startClock = formatClockTime(startsAt);
  const endClock = formatClockTime(endsAt);

  if (startClock && endClock) {
    return `${startClock} – ${endClock}`;
  }

  if (startClock) return startClock;

  return formatWhen(startsAt);
}

function EventCardSkeleton({ cardWidth, isCompact }) {
  const cardHeight = isCompact ? 182 : 192;

  return (
    <View
      style={[
        styles.card,
        {
          width: cardWidth || "100%",
          height: cardHeight,
        },
      ]}
    >
      <View style={styles.innerRow}>
        <Skeleton width="36%" height={cardHeight} radius={0} />

        <View style={styles.details}>
          <View style={styles.topMeta}>
            <Skeleton width={70} height={20} radius={999} />
            <Skeleton width={86} height={12} radius={6} />
          </View>

          <Skeleton width="88%" height={18} radius={6} />
          <Skeleton width="64%" height={13} radius={6} />
          <Skeleton width="74%" height={13} radius={6} />
          <Skeleton width={106} height={30} radius={10} />
        </View>
      </View>
    </View>
  );
}

// -----------------------------------------------------
// SINGLE EVENT CARD
// -----------------------------------------------------

function SingleEventCard({
  program,
  registered,
  offline = false,
  index = 0,
  cardStyle,
  cardWidth,
  onRegister,
  onOpenLocation,
}) {
  const { width } = useWindowDimensions();

  const [nowMs, setNowMs] = useState(() => Date.now());

  const posterUri = program?.poster_url || "";

  const imageKey = `${posterUri}|${offline ? "1" : "0"}`;

  const [failedKey, setFailedKey] = useState(null);

  const imgError = Boolean(posterUri) && failedKey === imageKey;

  const isCompact = width < 375;
  const cardHeight = isCompact ? 182 : 192;
  const posterWidth = "36%";
  const resolvedWidth = cardWidth || "100%";

  const loc = LOCATION[program.location_type] || LOCATION.virtual;

  const press = useSharedValue(1);

  const anim = useAnimatedStyle(() => ({
    transform: [{ scale: press.get() }],
  }));

  useEffect(() => {
    if (!registered) return;

    const timer = setInterval(() => {
      setNowMs(Date.now());
    }, 30000);

    return () => clearInterval(timer);
  }, [registered]);

  const fee = program.is_paid
    ? `${program.currency || "KES"} ${Number(
        program.amount || 0,
      ).toLocaleString()}`
    : "Free";

  const { isJoinBlocked, blockedLabel } = getSessionAvailability(
    program,
    nowMs,
  );

  const isButtonDisabled = Boolean(offline || (registered && isJoinBlocked));

  const actionLabel = offline
    ? "Offline"
    : registered
      ? isJoinBlocked
        ? blockedLabel
        : loc.action
      : "Register Now";

  const daysCount = getProgramDaysCount(program);

  const dateLabel = program.date || formatDateLabel(program.starts_at);

  const timeRangeLabel =
    program.time || formatTimeRange(program.starts_at, program.ends_at);

  const locationSummary = program.location_details
    ? `${loc.label} • ${program.location_details}`
    : daysCount > 1
      ? `${loc.label} • ${daysCount} days`
      : loc.label;

  const hasPosterUri = Boolean(posterUri) && !imgError;

  const handleCtaPress = () => {
    if (isButtonDisabled) return;

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});

    if (registered) {
      onOpenLocation?.(program);
    } else {
      onRegister?.(program);
    }
  };

  return (
    <Animated.View
      entering={FadeInDown.delay(index * 90).duration(500)}
      style={[
        styles.card,
        {
          width: resolvedWidth,
          height: cardHeight,
        },
        cardStyle,
        anim,
      ]}
    >
      <Pressable
        onPressIn={() => press.set(withSpring(0.985))}
        onPressOut={() => press.set(withSpring(1))}
        style={styles.innerRow}
        accessibilityRole="summary"
      >
        <View
          style={[
            styles.posterBox,
            {
              width: posterWidth,
              height: cardHeight,
            },
          ]}
          pointerEvents="none"
        >
          {hasPosterUri ? (
            <Image
              source={{ uri: posterUri }}
              style={styles.posterImage}
              contentFit="cover"
              cachePolicy="disk"
              onError={() => setFailedKey(imageKey)}
            />
          ) : (
            <View style={styles.posterFallback}>
              <Ionicons
                name="calendar-outline"
                size={26}
                color={PALETTE.accent}
              />

              <Text style={styles.fallbackLabel} numberOfLines={2}>
                {program.category || "Event"}
              </Text>
            </View>
          )}

          <LinearGradient
            colors={[
              "rgba(251,250,248,0)",
              "rgba(251,250,248,0.45)",
              PALETTE.cardBg,
              PALETTE.cardBg,
            ]}
            locations={[0, 0.6, 0.92, 1]}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={styles.fadeOverlay}
          />
        </View>

        <View style={styles.details}>
          <View style={styles.topMeta}>
            <View
              style={[
                styles.pill,
                {
                  backgroundColor: program.is_paid
                    ? "rgba(45,38,75,0.08)"
                    : PALETTE.accentSoft,
                },
              ]}
            >
              <Text
                style={[
                  styles.pillText,
                  {
                    color: program.is_paid ? PALETTE.support : PALETTE.accent,
                  },
                ]}
              >
                {program.is_paid ? fee.toUpperCase() : "FREE EVENT"}
              </Text>
            </View>

            <Text
              style={styles.categoryLabel}
              numberOfLines={1}
              ellipsizeMode="tail"
            >
              {program.category || "Wellness Program"}
            </Text>
          </View>

          <Text
            style={[styles.title, isCompact && styles.titleCompact]}
            numberOfLines={2}
            ellipsizeMode="tail"
          >
            {program.title}
          </Text>

          {!!dateLabel && (
            <View style={styles.infoRow}>
              <Ionicons
                name="calendar-outline"
                size={14}
                color={PALETTE.mutedText}
              />

              <Text style={styles.metaText} numberOfLines={1}>
                {dateLabel}
              </Text>
            </View>
          )}

          {!!timeRangeLabel && (
            <View style={styles.infoRow}>
              <Ionicons
                name="time-outline"
                size={14}
                color={PALETTE.mutedText}
              />

              <Text style={styles.metaText} numberOfLines={1}>
                {timeRangeLabel}
              </Text>
            </View>
          )}

          <View style={styles.infoRow}>
            <Ionicons name={loc.icon} size={14} color={PALETTE.mutedText} />

            <Text style={styles.metaText} numberOfLines={1}>
              {locationSummary}
            </Text>
          </View>

          <View style={styles.buttonRow}>
            <TouchableOpacity
              style={[
                styles.actionBtn,
                isButtonDisabled && styles.actionBtnDisabled,
              ]}
              onPress={handleCtaPress}
              disabled={isButtonDisabled}
              activeOpacity={0.85}
              accessibilityRole="button"
              accessibilityState={{
                disabled: isButtonDisabled,
              }}
            >
              <Text style={styles.actionBtnText} numberOfLines={1}>
                {actionLabel}
              </Text>

              <Ionicons
                name={
                  offline
                    ? "cloud-offline-outline"
                    : registered
                      ? isJoinBlocked
                        ? "time-outline"
                        : loc.actionIcon
                      : "arrow-forward"
                }
                size={15}
                color="#FFFFFF"
              />
            </TouchableOpacity>
          </View>
        </View>
      </Pressable>
    </Animated.View>
  );
}

// -----------------------------------------------------
// EVENT CARD
// -----------------------------------------------------

export default function EventCard({
  userId = null,
  offline = false,
  searchQuery = "",
  refreshTrigger = 0,
  program,
  registered,
  index = 0,
  cardStyle,
  cardWidth,
  onRegister,
  onOpenLocation,
}) {
  const router = useRouter();

  const { width } = useWindowDimensions();

  const joinInApp = useJoinSession();

  const isStandaloneList = !program;

  const initialSlice = isStandaloneList
    ? getCachedSliceSync(DASHBOARD_SCOPES.PROGRAMS, userId, {
        programs: [],
        registeredIds: [],
      })
    : {
        data: {
          programs: [],
          registeredIds: [],
        },
        error: null,
      };

  const [programs, setPrograms] = useState(initialSlice.data?.programs || []);

  const [registeredIds, setRegisteredIds] = useState(
    () => new Set(initialSlice.data?.registeredIds || []),
  );

  // Keep only the internally detected network state.
  const [isNetworkOffline, setIsNetworkOffline] = useState(false);

  // Derive the final offline state directly from the prop
  // and the internally detected network state.
  const isOfflineState = Boolean(offline || isNetworkOffline);

  const [loading, setLoading] = useState(
    isStandaloneList && Boolean(userId && !initialSlice.data?.programs?.length),
  );

  const isCompact = width < 375;

  const innerWidth = Math.max(280, Math.min(width - 32, 680));

  const peekCardWidth = Math.max(240, innerWidth - PEEK_WIDTH);

  const snapInterval = peekCardWidth + CARD_GAP;

  // ---------------------------------------------------
  // LOAD PROGRAMS
  // ---------------------------------------------------

  const loadPrograms = useCallback(async () => {
    if (!isStandaloneList) return;

    try {
      if (!userId) {
        setPrograms([]);
        setRegisteredIds(new Set());
        setLoading(false);
        setIsNetworkOffline(false);
        return;
      }

      // Read cached data first for immediate rendering.
      const cached = await readCachedSliceAsync(
        DASHBOARD_SCOPES.PROGRAMS,
        userId,
        {
          programs: [],
          registeredIds: [],
        },
      );

      if (cached.data) {
        setPrograms(cached.data.programs || []);

        setRegisteredIds(new Set(cached.data.registeredIds || []));

        setLoading(false);
      } else {
        setLoading(true);
      }

      // Check actual network connectivity.
      const nowOffline = await isOffline();

      setIsNetworkOffline(Boolean(nowOffline));

      // Synchronize with Supabase.
      const result = await syncProgramsSlice(userId);

      if (result?.data) {
        setPrograms(result.data.programs || []);

        setRegisteredIds(new Set(result.data.registeredIds || []));
      }
    } catch (err) {
      console.error("EventCard load failed:", err);
    } finally {
      setLoading(false);
    }
  }, [isStandaloneList, userId]);

  // ---------------------------------------------------
  // REFRESH WHEN SCREEN GETS FOCUS
  // ---------------------------------------------------

  useFocusEffect(
    useCallback(() => {
      loadPrograms();
    }, [loadPrograms]),
  );

  // ---------------------------------------------------
  // SUBSCRIBE TO DASHBOARD UPDATES
  // ---------------------------------------------------

  useEffect(() => {
    if (!isStandaloneList || !userId) return;

    return subscribeDashboardScope(DASHBOARD_SCOPES.PROGRAMS, (payload) => {
      if (payload.userId && payload.userId !== userId) {
        return;
      }

      if (payload.data) {
        setPrograms(payload.data.programs || []);

        setRegisteredIds(new Set(payload.data.registeredIds || []));
      }

      setLoading(false);
    });
  }, [isStandaloneList, userId]);

  // ---------------------------------------------------
  // DEFAULT PROGRAM ACTION
  // ---------------------------------------------------

  const handleDefaultAction = async (item) => {
    const networkOffline = await isOffline();

    setIsNetworkOffline(Boolean(networkOffline));

    if (offline || networkOffline) {
      Alert.alert("You're offline", "Reconnect to join or view live programs.");

      return;
    }

    if (onOpenLocation) {
      onOpenLocation(item);
      return;
    }

    const {
      id,
      title,
      starts_at,
      location_type,
      location_details,
      call_status,
    } = item;

    const { isJoinBlocked, blockedLabel } = getSessionAvailability(
      item,
      Date.now(),
    );

    if (isJoinBlocked) {
      Alert.alert(
        blockedLabel === "Not time yet"
          ? "Session not due yet"
          : "Session not started",
        blockedLabel === "Not time yet" && starts_at
          ? `This session is scheduled for ${formatDateLabel(
              starts_at,
            )} at ${formatClockTime(starts_at)}.`
          : "The host has not started this session yet. Please wait until it goes live.",
      );

      return;
    }

    // In-app video/audio session.
    if (location_type === "in_app_video" || location_type === "in_app_audio") {
      if (call_status !== "live" && call_status !== "active") {
        Alert.alert(
          "Session not started",
          "The host has not started this session yet.",
        );

        return;
      }

      joinInApp({
        kind: "program",
        roomId: id,
        role: "client",
        peerName: title,
        subtitle: "Live program",
        video: location_type === "in_app_video",
      });

      return;
    }

    // External virtual meeting.
    if (location_type === "virtual") {
      if (!location_details) {
        Alert.alert("Notice", "The meeting link is not yet available.");

        return;
      }

      const url = location_details.startsWith("http")
        ? location_details
        : `https://${location_details}`;

      Linking.openURL(url).catch(() =>
        Alert.alert("Error", "Could not open the meeting link."),
      );

      return;
    }

    // Phone session.
    if (location_type === "phone") {
      if (!location_details) {
        Alert.alert("Notice", "The phone number is not yet available.");

        return;
      }

      const cleanPhone = location_details.replace(/[^0-9+]/g, "");

      Linking.openURL(`tel:${cleanPhone}`).catch(() =>
        Alert.alert("Error", "Could not initiate the call."),
      );

      return;
    }

    // Physical venue.
    if (location_type === "physical") {
      Alert.alert(
        "Venue Location",
        location_details || "Venue details are not yet available.",
      );
    }
  };

  // ---------------------------------------------------
  // DEFAULT REGISTRATION ACTION
  // ---------------------------------------------------

  const handleDefaultRegister = async (item) => {
    const networkOffline = await isOffline();

    setIsNetworkOffline(Boolean(networkOffline));

    if (offline || networkOffline) {
      Alert.alert("You're offline", "Reconnect to register for programs.");

      return;
    }

    if (onRegister) {
      onRegister(item);
      return;
    }

    router.push({
      pathname: "programs/regPrograms",
      params: {
        programId: item.id,
        title: item.title,
        description: item.description,
        starts_at: item.starts_at,
        is_paid: item.is_paid,
        amount: item.amount,
      },
    });
  };

  // ---------------------------------------------------
  // INDIVIDUAL PROGRAM CARD
  // ---------------------------------------------------

  if (!isStandaloneList) {
    return (
      <SingleEventCard
        program={program}
        registered={registered}
        offline={isOfflineState}
        index={index}
        cardStyle={cardStyle}
        cardWidth={cardWidth}
        onRegister={onRegister}
        onOpenLocation={onOpenLocation}
      />
    );
  }

  // ---------------------------------------------------
  // LOADING STATE
  // ---------------------------------------------------

  if (loading && programs.length === 0) {
    return <EventCardSkeleton cardWidth="100%" isCompact={isCompact} />;
  }

  // ---------------------------------------------------
  // SEARCH FILTER
  // ---------------------------------------------------

  const q = String(searchQuery || "")
    .trim()
    .toLowerCase();

  const visiblePrograms = q
    ? programs.filter(
        (p) =>
          p.title?.toLowerCase().includes(q) ||
          p.category?.toLowerCase().includes(q) ||
          p.description?.toLowerCase().includes(q),
      )
    : programs;

  // ---------------------------------------------------
  // EMPTY STATE
  // ---------------------------------------------------

  if (visiblePrograms.length === 0) {
    return (
      <View style={styles.emptyCard}>
        <Text style={styles.emptyTitle}>No running program at the moment</Text>

        <Text style={styles.emptySubtitle}>
          There are no active or upcoming programs running right now. Check back
          soon or explore available sessions.
        </Text>

        <TouchableOpacity
          style={styles.emptyActionBtn}
          onPress={() => router.push("/programs")}
          activeOpacity={0.85}
        >
          <Text style={styles.emptyActionBtnText}>Browse Programs</Text>

          <Ionicons name="arrow-forward" size={14} color="#FFFFFF" />
        </TouchableOpacity>
      </View>
    );
  }

  // ---------------------------------------------------
  // MULTIPLE PROGRAMS
  // ---------------------------------------------------

  if (visiblePrograms.length > 1) {
    return (
      <FlatList
        data={visiblePrograms}
        keyExtractor={(item) => String(item.id)}
        horizontal
        showsHorizontalScrollIndicator={false}
        decelerationRate="fast"
        snapToInterval={snapInterval}
        snapToAlignment="start"
        disableIntervalMomentum
        style={{ marginRight: -16 }}
        contentContainerStyle={{
          paddingRight: 16,
          gap: CARD_GAP,
        }}
        renderItem={({ item, index: idx }) => (
          <SingleEventCard
            program={item}
            registered={registeredIds.has(item.id)}
            offline={isOfflineState}
            index={idx}
            cardWidth={peekCardWidth}
            onRegister={handleDefaultRegister}
            onOpenLocation={handleDefaultAction}
          />
        )}
      />
    );
  }

  // ---------------------------------------------------
  // SINGLE PROGRAM
  // ---------------------------------------------------

  return (
    <SingleEventCard
      program={visiblePrograms[0]}
      registered={registeredIds.has(visiblePrograms[0].id)}
      offline={isOfflineState}
      index={0}
      onRegister={handleDefaultRegister}
      onOpenLocation={handleDefaultAction}
    />
  );
}

// -----------------------------------------------------
// STYLES
// -----------------------------------------------------

const styles = StyleSheet.create({
  card: {
    backgroundColor: PALETTE.cardBg,
    borderRadius: 23,
    borderWidth: 1.2,
    borderColor: PALETTE.border,
    overflow: "hidden",
    shadowColor: PALETTE.support,
    shadowOffset: {
      width: 0,
      height: 3,
    },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },

  innerRow: {
    flex: 1,
    flexDirection: "row",
  },

  posterBox: {
    overflow: "hidden",
    backgroundColor: PALETTE.accentSoft,
    marginRight: -1,
  },

  posterImage: {
    width: "100%",
    height: "100%",
  },

  posterFallback: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 10,
    gap: 6,
  },

  fallbackLabel: {
    fontSize: 11,
    fontWeight: "700",
    color: PALETTE.support,
    textAlign: "center",
  },

  fadeOverlay: {
    position: "absolute",
    top: 0,
    right: -1,
    bottom: 0,
    width: 44,
  },

  details: {
    flex: 1,
    minWidth: 0,
    paddingVertical: 10,
    paddingHorizontal: 10,
    justifyContent: "space-between",
  },

  topMeta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    minWidth: 0,
  },

  pill: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    flexShrink: 0,
  },

  pillText: {
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 0.25,
  },

  categoryLabel: {
    flex: 1,
    minWidth: 0,
    fontSize: 10.5,
    fontWeight: "500",
    color: PALETTE.mutedText,
  },

  title: {
    fontSize: 15.5,
    lineHeight: 19.5,
    fontWeight: "800",
    color: PALETTE.support,
    letterSpacing: -0.3,
  },

  titleCompact: {
    fontSize: 14,
    lineHeight: 18,
  },

  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    minWidth: 0,
  },

  metaText: {
    flex: 1,
    minWidth: 0,
    fontSize: 11,
    fontWeight: "500",
    color: PALETTE.mutedText,
  },

  buttonRow: {
    flexDirection: "row",
    alignItems: "center",
  },

  actionBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "flex-start",
    gap: 7,
    backgroundColor: PALETTE.accent,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 10,
  },

  actionBtnDisabled: {
    backgroundColor: "#94A3B8",
  },

  actionBtnText: {
    color: "#FFFFFF",
    fontSize: 12,
    lineHeight: 16,
    fontWeight: "700",
  },

  emptyCard: {
    backgroundColor: PALETTE.cardBg,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: PALETTE.border,
    padding: 18,
    alignItems: "flex-start",
    gap: 8,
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
    marginTop: 4,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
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
