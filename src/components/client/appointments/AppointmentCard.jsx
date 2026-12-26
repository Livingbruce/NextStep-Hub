import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import { Image, Pressable, Text, TouchableOpacity, View } from "react-native";
import {
  APPOINTMENT_SCOPES,
  getCachedAppointmentSliceSync,
  readCachedAppointmentSliceAsync,
  subscribeAppointmentScope,
} from "../../../../libs/appointmentsSync";
import {
  PALETTE,
  cardStyles as styles,
} from "../../../styles/(client)/appointments/Appointments";
import Skeleton from "../home/Skeleton";

function getInitials(name = "Counselor") {
  const parts = String(name || "")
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

function getStatusMeta(variant, isMissed = false) {
  if (variant === "canceled") {
    return {
      label: "Canceled",
      badgeStyle: styles.statusBadgeCanceled,
      textStyle: styles.statusTextCanceled,
    };
  }

  if (isMissed) {
    return {
      label: "Missed",
      badgeStyle: styles.statusBadgeCanceled,
      textStyle: styles.statusTextCanceled,
    };
  }

  if (variant === "completed") {
    return {
      label: "Completed",
      badgeStyle: styles.statusBadgeCompleted,
      textStyle: styles.statusTextCompleted,
    };
  }

  return {
    label: "Upcoming",
    badgeStyle: styles.statusBadgeUpcoming,
    textStyle: styles.statusTextUpcoming,
  };
}

function findItemInGroups(groups, appointmentId, fallbackVariant) {
  if (!groups || !appointmentId) {
    return null;
  }

  for (const key of ["upcoming", "completed", "canceled"]) {
    const list = groups[key];

    if (!Array.isArray(list)) {
      continue;
    }

    const found = list.find((entry) => entry?.id === appointmentId);

    if (found) {
      return fallbackVariant ? { ...found, variant: fallbackVariant } : found;
    }
  }

  return null;
}

export function isUpcomingCallActive(item, liveMap) {
  const ids = [item?.raw?.id, item?.id].filter(Boolean);

  if (!liveMap || ids.length === 0) {
    return false;
  }

  let liveEntry = null;
  let found = false;

  if (liveMap instanceof Map) {
    for (const id of ids) {
      if (liveMap.has(id)) {
        liveEntry = liveMap.get(id);
        found = true;
        break;
      }
    }
  } else if (typeof liveMap === "object") {
    for (const id of ids) {
      if (Object.prototype.hasOwnProperty.call(liveMap, id)) {
        liveEntry = liveMap[id];
        found = true;
        break;
      }
    }
  }

  if (!found) {
    return false;
  }

  if (typeof liveEntry === "boolean") {
    return liveEntry;
  }

  if (!liveEntry || typeof liveEntry !== "object") {
    return false;
  }

  if (typeof liveEntry.active === "boolean") {
    return liveEntry.active;
  }

  if (typeof liveEntry.isLive === "boolean") {
    return liveEntry.isLive;
  }

  return ["active", "live", "ongoing", "in_progress"].includes(
    String(liveEntry.status || "").toLowerCase(),
  );
}

export function AppointmentCardSkeleton() {
  return (
    <View style={styles.card}>
      <View style={styles.topRow}>
        <Skeleton width={64} height={64} radius={14} />

        <View style={styles.infoCol}>
          <View style={styles.nameBadgeRow}>
            <Skeleton width="58%" height={16} radius={6} />
            <Skeleton width={56} height={18} radius={999} />
          </View>

          <Skeleton width="42%" height={13} radius={6} />
          <Skeleton width="72%" height={13} radius={6} />
        </View>

        <Skeleton width={38} height={38} radius={19} />
      </View>

      <View style={styles.actionsRow}>
        <Skeleton
          width="48.5%"
          height={38}
          radius={11}
          style={styles.skeletonHalfBtn}
        />

        <Skeleton
          width="48.5%"
          height={38}
          radius={11}
          style={styles.skeletonHalfBtn}
        />
      </View>
    </View>
  );
}

export default function AppointmentCard({
  item: propItem = null,
  appointmentId = null,
  userId = null,
  variant = "upcoming",
  loading = false,
  liveMap = null,
  onCardPress = null,
  onJoinCall = () => {},
  onReschedule = () => {},
  onBookAgain = () => {},
  onLeaveReview = () => {},
  onRebook = () => {},
  onViewDetails = () => {},
}) {
  const [imgError, setImgError] = useState(false);

  const [syncedItem, setSyncedItem] = useState(() => {
    if (propItem) {
      return propItem;
    }

    const cached = getCachedAppointmentSliceSync(
      APPOINTMENT_SCOPES.LIST,
      userId,
      null,
    ).data;

    return findItemInGroups(cached, appointmentId, variant);
  });

  // Only subscribe to cached appointment data when the parent does not
  // provide an appointment object.
  //
  // propItem is used directly during rendering. It does not need to be
  // copied into local state through an effect.
  useEffect(() => {
    if (propItem || !appointmentId) {
      return undefined;
    }

    let active = true;

    const updateFromCache = (data) => {
      if (!active) {
        return;
      }

      const found = findItemInGroups(data, appointmentId, variant);

      if (found) {
        setSyncedItem(found);
      }
    };

    readCachedAppointmentSliceAsync(APPOINTMENT_SCOPES.LIST, userId, null)
      .then((res) => {
        updateFromCache(res?.data);
      })
      .catch((error) => {
        console.error("Error reading cached appointment:", error);
      });

    const unsubscribe = subscribeAppointmentScope(
      APPOINTMENT_SCOPES.LIST,
      (payload) => {
        if (!active) {
          return;
        }

        if (!userId || !payload?.userId || payload.userId === userId) {
          updateFromCache(payload?.data);
        }
      },
    );

    return () => {
      active = false;
      unsubscribe();
    };
  }, [propItem, appointmentId, userId, variant]);

  // Prefer the latest parent-provided object.
  // Fall back to the locally synchronized cached object.
  const item = propItem || syncedItem;

  if (loading || !item) {
    return <AppointmentCardSkeleton />;
  }

  const activeVariant = item.variant || variant;
  const isMissed = Boolean(item.isMissed);

  const counselorMissed =
    activeVariant === "completed" && isMissed && item.missedBy === "counselor";

  const isVideo = item.mode === "video" || item.isVirtual === true;

  const statusMeta = getStatusMeta(activeVariant, isMissed);

  const canOpenInfoOnCardPress =
    (activeVariant === "upcoming" || activeVariant === "completed") &&
    typeof onCardPress === "function";

  const callActive =
    activeVariant === "upcoming" && isUpcomingCallActive(item, liveMap);

  const hasAvatar =
    typeof item.counselorAvatar === "string" &&
    item.counselorAvatar.trim().length > 0 &&
    !imgError;

  const rightIconName =
    activeVariant === "canceled" && isVideo
      ? "videocam-off"
      : isVideo
        ? "videocam"
        : "call";

  const modeLabel = item.modeLabel || (isVideo ? "Video Call" : "Voice Call");

  const scheduleLabel =
    item.scheduleLabel ||
    [item.dateLabel, item.timeLabel].filter(Boolean).join(" | ");

  const primaryAction =
    activeVariant === "upcoming"
      ? {
          label: callActive ? "Join Call" : "Join Session",
          filled: true,
          disabled: !callActive,
          onPress: () => onJoinCall(item),
        }
      : activeVariant === "completed"
        ? counselorMissed
          ? {
              label: "Reschedule",
              filled: true,
              disabled: false,
              onPress: () => onReschedule(item),
            }
          : {
              label: "Leave a review",
              filled: true,
              disabled: false,
              onPress: () => onLeaveReview(item),
            }
        : {
            label: "Rebook Session",
            filled: true,
            disabled: false,
            onPress: () => onRebook(item),
          };

  const secondaryAction =
    activeVariant === "upcoming"
      ? {
          label: "Reschedule",
          filled: false,
          disabled: false,
          onPress: () => onReschedule(item),
        }
      : activeVariant === "completed"
        ? {
            label: "Book again",
            filled: false,
            disabled: false,
            onPress: () => onBookAgain(item),
          }
        : {
            label: "View Details",
            filled: false,
            disabled: false,
            onPress: () => onViewDetails(item),
          };

  const orderedButtons =
    activeVariant === "completed"
      ? [secondaryAction, primaryAction]
      : [primaryAction, secondaryAction];

  const handleOpenInfo = () => {
    if (typeof onCardPress === "function") {
      onCardPress(item);
    } else {
      onViewDetails(item);
    }
  };

  return (
    <Pressable
      style={styles.card}
      disabled={!canOpenInfoOnCardPress}
      onPress={() => canOpenInfoOnCardPress && onCardPress(item)}
    >
      <View style={styles.topRow}>
        <View style={styles.avatarBox}>
          {hasAvatar ? (
            <Image
              source={{ uri: item.counselorAvatar }}
              style={styles.avatarImg}
              resizeMode="cover"
              onError={() => setImgError(true)}
            />
          ) : (
            <Text style={styles.initialsText}>
              {item.initials || getInitials(item.counselorName)}
            </Text>
          )}
        </View>

        <View style={styles.infoCol}>
          <View style={styles.nameBadgeRow}>
            <Text style={styles.counselorName} numberOfLines={1}>
              {item.counselorName || "Counselor"}
            </Text>

            <View style={[styles.statusBadge, statusMeta.badgeStyle]}>
              <Text
                style={[styles.statusBadgeText, statusMeta.textStyle]}
                numberOfLines={1}
              >
                {statusMeta.label}
              </Text>
            </View>
          </View>

          <View style={styles.modeRow}>
            <Ionicons
              name={isVideo ? "videocam-outline" : "call-outline"}
              size={13}
              color={PALETTE.mutedText}
            />

            <Text style={styles.modeText} numberOfLines={1}>
              {modeLabel}
            </Text>
          </View>

          {!!scheduleLabel && (
            <Text style={styles.scheduleText} numberOfLines={1}>
              {scheduleLabel}
            </Text>
          )}
        </View>

        <View style={styles.rightIconCircle}>
          <Ionicons
            name={rightIconName}
            size={17}
            color={
              activeVariant === "canceled" ? PALETTE.mutedText : PALETTE.accent
            }
          />
        </View>
      </View>

      {activeVariant === "upcoming" && (
        <TouchableOpacity
          onPress={handleOpenInfo}
          activeOpacity={0.75}
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            paddingTop: 8,
            paddingBottom: 2,
          }}
          accessibilityRole="button"
          accessibilityLabel="Session info and cancel options"
        >
          <View style={{ flexDirection: "row", alignItems: "center", gap: 5 }}>
            <Ionicons
              name="information-circle-outline"
              size={14}
              color={PALETTE.mutedText}
            />

            <Text
              style={{
                fontSize: 12,
                color: PALETTE.mutedText,
                fontWeight: "600",
              }}
            >
              Session info & cancel option
            </Text>
          </View>

          <Ionicons
            name="chevron-forward"
            size={14}
            color={PALETTE.mutedText}
          />
        </TouchableOpacity>
      )}

      <View style={styles.actionsRow}>
        {orderedButtons.map((btn) => (
          <TouchableOpacity
            key={btn.label}
            style={[
              styles.actionBtn,
              btn.filled ? styles.actionBtnFilled : styles.actionBtnOutlined,
              btn.disabled && styles.actionBtnDisabled,
              btn.disabled && {
                opacity: 0.5,
                backgroundColor: btn.filled ? "#94A3B8" : undefined,
              },
            ]}
            disabled={btn.disabled}
            onPress={btn.onPress}
            activeOpacity={0.82}
          >
            <Text
              style={[
                styles.actionBtnText,
                btn.filled
                  ? styles.actionBtnTextFilled
                  : styles.actionBtnTextOutlined,
              ]}
              numberOfLines={1}
            >
              {btn.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </Pressable>
  );
}
