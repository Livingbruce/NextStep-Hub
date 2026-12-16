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
  if (parts.length === 1) return parts[0][0].toUpperCase();
  return "C";
}

function getStatusMeta(variant) {
  if (variant === "completed") {
    return {
      label: "Completed",
      badgeStyle: styles.statusBadgeCompleted,
      textStyle: styles.statusTextCompleted,
    };
  }
  if (variant === "canceled") {
    return {
      label: "Canceled",
      badgeStyle: styles.statusBadgeCanceled,
      textStyle: styles.statusTextCanceled,
    };
  }
  return {
    label: "Upcoming",
    badgeStyle: styles.statusBadgeUpcoming,
    textStyle: styles.statusTextUpcoming,
  };
}

function findItemInGroups(groups, appointmentId, fallbackVariant) {
  if (!groups || !appointmentId) return null;
  for (const key of ["upcoming", "completed", "canceled"]) {
    const list = groups[key];
    if (!Array.isArray(list)) continue;
    const found = list.find((entry) => entry?.id === appointmentId);
    if (found) {
      return fallbackVariant ? { ...found, variant: fallbackVariant } : found;
    }
  }
  return null;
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
    if (propItem) return propItem;
    const cached = getCachedAppointmentSliceSync(
      APPOINTMENT_SCOPES.LIST,
      userId,
      null,
    ).data;
    return findItemInGroups(cached, appointmentId, variant);
  });

  useEffect(() => {
    if (propItem) {
      setSyncedItem(propItem);
      return;
    }
    if (!appointmentId) return;

    let active = true;
    readCachedAppointmentSliceAsync(APPOINTMENT_SCOPES.LIST, userId, null).then(
      (res) => {
        if (!active) return;
        const found = findItemInGroups(res?.data, appointmentId, variant);
        if (found) setSyncedItem(found);
      },
    );

    const unsubscribe = subscribeAppointmentScope(
      APPOINTMENT_SCOPES.LIST,
      (payload) => {
        if (!active) return;
        if (!userId || !payload?.userId || payload.userId === userId) {
          const found = findItemInGroups(payload?.data, appointmentId, variant);
          if (found) setSyncedItem(found);
        }
      },
    );

    return () => {
      active = false;
      unsubscribe();
    };
  }, [propItem, appointmentId, userId, variant]);

  const item = propItem || syncedItem;

  if (loading || !item) {
    return <AppointmentCardSkeleton />;
  }

  const activeVariant = item.variant || variant;
  const isVideo = item.mode === "video" || item.isVirtual === true;
  const statusMeta = getStatusMeta(activeVariant);
  const canOpenInfoOnCardPress =
    (activeVariant === "upcoming" || activeVariant === "completed") &&
    typeof onCardPress === "function";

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
          label: "Join Call",
          filled: true,
          disabled: item.canJoin === false,
          onPress: () => onJoinCall(item),
        }
      : activeVariant === "completed"
        ? {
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

      <View style={styles.actionsRow}>
        {orderedButtons.map((btn) => (
          <TouchableOpacity
            key={btn.label}
            style={[
              styles.actionBtn,
              btn.filled ? styles.actionBtnFilled : styles.actionBtnOutlined,
              btn.disabled && styles.actionBtnDisabled,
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
