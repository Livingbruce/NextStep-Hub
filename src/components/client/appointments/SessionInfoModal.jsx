import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import {
  Image,
  Modal,
  Pressable,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import {
  APPOINTMENT_SCOPES,
  getCachedAppointmentSliceSync,
  readCachedAppointmentSliceAsync,
  subscribeAppointmentScope,
} from "../../../../libs/appointmentsSync";
import {
  PALETTE,
  modalStyles as styles,
} from "../../../styles/(client)/appointments/Appointments";
import { isUpcomingCallActive } from "./AppointmentCard";

function DetailRow({ icon, label, value }) {
  if (!value) return null;

  return (
    <View style={styles.detailRow}>
      <View style={styles.detailIconWrap}>
        <Ionicons name={icon} size={16} color={PALETTE.accent} />
      </View>

      <View style={styles.detailTextCol}>
        <Text style={styles.detailLabel}>{label}</Text>
        <Text style={styles.detailValue}>{value}</Text>
      </View>
    </View>
  );
}

export default function SessionInfoModal({
  visible: propVisible = undefined,
  session: propSession = null,
  userId = null,
  liveMap = null,
  onClose = () => {},
  onPrimaryPress = () => {},
  onSecondaryPress = () => {},
}) {
  const [cachedSession, setCachedSession] = useState(
    () =>
      getCachedAppointmentSliceSync(APPOINTMENT_SCOPES.MODAL, userId, null)
        .data,
  );

  useEffect(() => {
    // The parent owns the session when one is supplied.
    if (propSession !== undefined && propSession !== null) {
      return;
    }

    let active = true;

    readCachedAppointmentSliceAsync(APPOINTMENT_SCOPES.MODAL, userId, null)
      .then((res) => {
        if (active && res) {
          setCachedSession(res.data || null);
        }
      })
      .catch((error) => {
        console.error("Failed to read cached session:", error);
      });

    const unsubscribe = subscribeAppointmentScope(
      APPOINTMENT_SCOPES.MODAL,
      (payload) => {
        if (!active) return;

        if (!userId || !payload?.userId || payload.userId === userId) {
          setCachedSession(payload?.data || null);
        }
      },
    );

    return () => {
      active = false;
      unsubscribe();
    };
  }, [propSession, userId]);

  const session =
    propSession !== undefined && propSession !== null
      ? propSession
      : cachedSession;

  const visible = propVisible !== undefined ? propVisible : Boolean(session);

  if (!session) return null;

  return (
    <SessionInfoModalContent
      key={session.id || session.appointmentId || "session-info"}
      visible={visible}
      session={session}
      liveMap={liveMap}
      onClose={onClose}
      onPrimaryPress={onPrimaryPress}
      onSecondaryPress={onSecondaryPress}
    />
  );
}

function SessionInfoModalContent({
  visible,
  session,
  liveMap,
  onClose,
  onPrimaryPress,
  onSecondaryPress,
}) {
  const [imgError, setImgError] = useState(false);

  const hasAvatar =
    typeof session.counselorAvatar === "string" &&
    session.counselorAvatar.trim().length > 0 &&
    !imgError;

  const isUpcoming = session.variant === "upcoming";
  const callActive = isUpcoming && isUpcomingCallActive(session, liveMap);

  const primaryLabel =
    session.variant === "completed"
      ? "Leave a review"
      : session.variant === "canceled"
        ? "Rebook Session"
        : callActive
          ? "Join Call"
          : "Call Not Live";

  const primaryDisabled = isUpcoming && !callActive;
  const secondaryLabel = isUpcoming ? "Cancel Session" : "Book Again";

  return (
    <Modal
      visible={visible}
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.modalRoot}>
        <Pressable
          style={styles.backdrop}
          onPress={onClose}
          accessibilityLabel="Close session information backdrop"
        />

        <View style={styles.sheetCard}>
          <View style={styles.handle} />

          <View style={styles.sheetHeader}>
            <Text style={styles.sheetTitle}>Session Information</Text>

            <TouchableOpacity
              style={styles.closeBtn}
              onPress={onClose}
              activeOpacity={0.75}
              accessibilityRole="button"
              accessibilityLabel="Close session information"
            >
              <Ionicons name="close" size={18} color={PALETTE.support} />
            </TouchableOpacity>
          </View>

          <ScrollView
            style={styles.bodyScroll}
            contentContainerStyle={styles.bodyContent}
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.counselorHeader}>
              <View style={styles.avatarBox}>
                {hasAvatar ? (
                  <Image
                    source={{ uri: session.counselorAvatar }}
                    style={styles.avatarImg}
                    resizeMode="cover"
                    onError={() => setImgError(true)}
                  />
                ) : (
                  <Text style={styles.initialsText}>
                    {session.initials || "C"}
                  </Text>
                )}
              </View>

              <View style={styles.counselorMeta}>
                <View style={styles.nameRow}>
                  <Text style={styles.counselorName} numberOfLines={1}>
                    {session.counselorName || "Counselor"}
                  </Text>

                  <View style={styles.statusPill}>
                    <Text style={styles.statusPillText}>
                      {session.statusLabel || "Completed"}
                    </Text>
                  </View>
                </View>

                <Text style={styles.counselorRole} numberOfLines={1}>
                  {session.counselorRole || "Licensed Counselor"}
                </Text>

                {session.rating ? (
                  <View style={styles.ratingRow}>
                    <Ionicons name="star" size={13} color={PALETTE.dotAlert} />

                    <Text style={styles.ratingText}>
                      {session.rating}
                      {session.reviewCount
                        ? ` (${session.reviewCount} reviews)`
                        : ""}
                    </Text>
                  </View>
                ) : null}
              </View>
            </View>

            <View style={styles.detailsBox}>
              <DetailRow
                icon="calendar-outline"
                label="Date & Time"
                value={session.fullDateTime || session.scheduleLabel}
              />

              <View style={styles.hairline} />

              <DetailRow
                icon="chatbubbles-outline"
                label="Consultation Type"
                value={
                  session.consultationType ||
                  session.modeLabel ||
                  "Counseling Session"
                }
              />

              <View style={styles.hairline} />

              <DetailRow
                icon="checkmark-circle-outline"
                label="Status"
                value={session.statusDetail || session.statusLabel}
              />

              {session.notes ? (
                <>
                  <View style={styles.hairline} />

                  <DetailRow
                    icon="document-text-outline"
                    label="Session Notes"
                    value={session.notes}
                  />
                </>
              ) : null}

              {session.amountPaid ? (
                <>
                  <View style={styles.hairline} />

                  <DetailRow
                    icon="card-outline"
                    label="Amount Paid"
                    value={session.amountPaid}
                  />
                </>
              ) : null}
            </View>
          </ScrollView>

          <View style={styles.footerBtns}>
            <TouchableOpacity
              style={[
                styles.primaryBtn,
                primaryDisabled && {
                  opacity: 0.5,
                  backgroundColor: "#94A3B8",
                },
              ]}
              disabled={primaryDisabled}
              onPress={() => {
                if (!primaryDisabled) {
                  onPrimaryPress(session);
                }
              }}
              activeOpacity={0.85}
            >
              <Text style={styles.primaryBtnText}>{primaryLabel}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.secondaryBtn}
              onPress={() => onSecondaryPress(session)}
              activeOpacity={0.85}
            >
              <Text style={styles.secondaryBtnText}>{secondaryLabel}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}
