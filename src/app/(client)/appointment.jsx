import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Alert,
  RefreshControl,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  APPOINTMENT_SCOPES,
  attachAppointmentsLiveSync,
  getCachedAppointmentSliceSync,
  readCachedAppointmentSliceAsync,
  subscribeAppointmentScope,
  syncAppointmentsData,
  syncSelectedSessionSlice,
  verifyAppointmentsAuth,
} from "../../../libs/appointmentsSync";
import { supabase } from "../../../libs/supabase";
import useJoinSession from "../../components/call/useJoinSession";
import AppointmentCard, {
  AppointmentCardSkeleton,
} from "../../components/client/appointments/AppointmentCard";
import AppointmentTabs from "../../components/client/appointments/AppointmentTab";
import SessionInfoModal from "../../components/client/appointments/SessionInfoModal";
import { useIncomingCall } from "../../context/IncomingCallContext";
import {
  PALETTE,
  screenStyles as styles,
} from "../../styles/(client)/appointments/Appointments";

const EMPTY_GROUPS = {
  upcoming: [],
  completed: [],
  canceled: [],
};

export default function AppointmentScreen() {
  const router = useRouter();
  const [userId, setUserId] = useState(null);
  const [grouped, setGrouped] = useState(
    () =>
      getCachedAppointmentSliceSync(APPOINTMENT_SCOPES.LIST, null, EMPTY_GROUPS)
        .data,
  );
  const [selectedSession, setSelectedSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState("upcoming");
  const hasLoaded = useRef(false);

  const joinInApp = useJoinSession();
  const { liveMap } = useIncomingCall();

  useEffect(() => {
    let active = true;
    let detachLive = () => {};
    let unsubList = () => {};
    let unsubModal = () => {};

    (async () => {
      const auth = await verifyAppointmentsAuth();
      if (!active) return;

      if (auth.userId) {
        setUserId(auth.userId);

        const cached = await readCachedAppointmentSliceAsync(
          APPOINTMENT_SCOPES.LIST,
          auth.userId,
          EMPTY_GROUPS,
        );
        if (active && cached?.data) {
          setGrouped(cached.data);
        }

        unsubList = subscribeAppointmentScope(
          APPOINTMENT_SCOPES.LIST,
          (payload) => {
            if (!active) return;
            if (!payload?.userId || payload.userId === auth.userId) {
              setGrouped(payload?.data || EMPTY_GROUPS);
            }
          },
        );

        unsubModal = subscribeAppointmentScope(
          APPOINTMENT_SCOPES.MODAL,
          (payload) => {
            if (!active) return;
            if (!payload?.userId || payload.userId === auth.userId) {
              setSelectedSession(payload?.data || null);
            }
          },
        );

        detachLive = attachAppointmentsLiveSync(auth.userId);
      }
    })();

    return () => {
      active = false;
      unsubList();
      unsubModal();
      detachLive();
    };
  }, []);

  const runSync = useCallback(
    async ({ showSpinner = false } = {}) => {
      try {
        if (showSpinner && !hasLoaded.current) setLoading(true);
        const res = await syncAppointmentsData({
          preferredUserId: userId,
          liveMap,
        });
        if (res?.userId) {
          setUserId(res.userId);
        }
        const nextGroups = res?.results?.[APPOINTMENT_SCOPES.LIST]?.data;
        if (nextGroups) {
          setGrouped(nextGroups);
        }
        hasLoaded.current = true;
      } catch (err) {
        console.error("Error syncing appointments:", err);
        Alert.alert("Couldn't load appointments", "Pull down to try again.");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [userId, liveMap],
  );

  useFocusEffect(
    useCallback(() => {
      runSync({ showSpinner: !hasLoaded.current });
    }, [runSync]),
  );

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    runSync({ showSpinner: false });
  }, [runSync]);

  const items = useMemo(() => grouped?.[activeTab] || [], [grouped, activeTab]);

  const openSessionModal = async (session) => {
    setSelectedSession(session);
    if (userId) {
      await syncSelectedSessionSlice(userId, session);
    }
  };

  const closeSessionModal = async () => {
    setSelectedSession(null);
    if (userId) {
      await syncSelectedSessionSlice(userId, null);
    }
  };

  const handleBackPress = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/(client)/home");
    }
  };

  const handleBookNewAppointment = () => {
    router.push("/appointments/newAppointments");
  };

  const handleJoinCall = (item) => {
    const apt = item.raw || item;
    joinInApp({
      appointmentId: apt.id,
      role: "client",
      peerName: `Counselor ${item.counselorName}`,
      subtitle: `${apt.counseling_type || "Counseling"} session`,
      video: item.mode === "video",
    });
  };

  const handleReschedule = (item) => {
    router.push({
      pathname: "/appointments/newAppointments",
      params: { rescheduleId: item.id, counselorId: item.raw?.counselor_id },
    });
  };

  const handleBookAgain = (item) => {
    router.push({
      pathname: "/appointments/newAppointments",
      params: { counselorId: item.raw?.counselor_id },
    });
  };

  const handleLeaveReview = (item) => {
    Alert.prompt
      ? Alert.prompt(
          "Leave a review",
          `Share feedback for ${item.counselorName}`,
          [
            { text: "Cancel", style: "cancel" },
            {
              text: "Submit",
              onPress: async (feedbackText) => {
                const clean = String(feedbackText || "").trim();
                if (!clean) return;
                const {
                  data: { user },
                } = await supabase.auth.getUser();
                if (!user) return;
                const { error } = await supabase
                  .from("appointment_reviews")
                  .insert([
                    {
                      appointment_id: item.id,
                      reviewer_id: user.id,
                      reviewer_role: "client",
                      feedback_text: clean,
                    },
                  ]);
                if (error) {
                  Alert.alert(
                    "Error",
                    error.message || "Could not submit review.",
                  );
                } else {
                  runSync({ showSpinner: false });
                }
              },
            },
          ],
        )
      : Alert.alert("Leave a review", `Feedback for ${item.counselorName}`);
  };

  const handleRebook = (item) => {
    router.push({
      pathname: "/appointments/newAppointments",
      params: { counselorId: item.raw?.counselor_id },
    });
  };

  const handleViewDetails = (item) => {
    openSessionModal(item);
  };

  return (
    <SafeAreaView style={styles.screen} edges={["top"]}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.iconBtn}
          onPress={handleBackPress}
          activeOpacity={0.78}
          accessibilityRole="button"
          accessibilityLabel="Go back"
        >
          <Ionicons name="chevron-back" size={20} color={PALETTE.support} />
        </TouchableOpacity>

        <Text style={styles.headerTitle}>My Appointment</Text>

        <TouchableOpacity
          style={styles.iconBtn}
          onPress={() => router.push("/notifications")}
          activeOpacity={0.78}
          accessibilityRole="button"
          accessibilityLabel="Notifications"
        >
          <Ionicons
            name="notifications-outline"
            size={19}
            color={PALETTE.support}
          />
          <View style={styles.alertDot} />
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={PALETTE.accent}
            colors={[PALETTE.accent]}
          />
        }
      >
        <View style={styles.inner}>
          <AppointmentTabs
            userId={userId}
            activeTab={activeTab}
            onChange={setActiveTab}
            loading={loading && !hasLoaded.current}
          />

          {loading && !hasLoaded.current ? (
            <View style={styles.listStack}>
              <AppointmentCardSkeleton />
              <AppointmentCardSkeleton />
            </View>
          ) : items.length > 0 ? (
            <View style={styles.listStack}>
              {items.map((item) => (
                <AppointmentCard
                  key={item.id}
                  item={item}
                  appointmentId={item.id}
                  userId={userId}
                  variant={activeTab}
                  onCardPress={openSessionModal}
                  onJoinCall={handleJoinCall}
                  onReschedule={handleReschedule}
                  onBookAgain={handleBookAgain}
                  onLeaveReview={handleLeaveReview}
                  onRebook={handleRebook}
                  onViewDetails={handleViewDetails}
                />
              ))}
            </View>
          ) : (
            <View style={styles.emptyBox}>
              <Ionicons
                name="calendar-clear-outline"
                size={26}
                color={PALETTE.mutedText}
              />
              <Text style={styles.emptyTitle}>No {activeTab} appointments</Text>
              <Text style={styles.emptySubtitle}>
                Appointments in this tab will show up here as soon as they are
                available.
              </Text>
              <TouchableOpacity
                style={styles.emptyActionBtn}
                onPress={handleBookNewAppointment}
                activeOpacity={0.85}
                accessibilityRole="button"
                accessibilityLabel="Book new appointment"
              >
                <Text style={styles.emptyActionBtnText}>
                  Book new appointment
                </Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </ScrollView>

      <SessionInfoModal
        visible={Boolean(selectedSession)}
        session={selectedSession}
        userId={userId}
        onClose={closeSessionModal}
        onPrimaryPress={async (session) => {
          await closeSessionModal();
          if (session.variant === "completed") {
            handleLeaveReview(session);
          } else if (session.variant === "canceled") {
            handleRebook(session);
          } else {
            handleJoinCall(session);
          }
        }}
        onSecondaryPress={async (session) => {
          await closeSessionModal();
          if (session.variant === "upcoming") {
            handleReschedule(session);
          } else {
            handleBookAgain(session);
          }
        }}
      />
    </SafeAreaView>
  );
}
