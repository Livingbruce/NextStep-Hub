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
  isUpcomingCallActive,
} from "../../components/client/appointments/AppointmentCard";
import AppointmentTabs from "../../components/client/appointments/AppointmentTab";
import CancelSessionModal from "../../components/client/appointments/CancelSessionModal";
import LeaveReviewModal from "../../components/client/appointments/LeaveReviewModal";
import RescheduleModal from "../../components/client/appointments/RescheduleModal";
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
  const [reviewSession, setReviewSession] = useState(null);
  const [rescheduleSession, setRescheduleSession] = useState(null);
  const [cancelSession, setCancelSession] = useState(null);

  const [reviewsByAppointmentId, setReviewsByAppointmentId] = useState({});
  const [submittingReview, setSubmittingReview] = useState(false);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState("upcoming");

  const hasLoaded = useRef(false);

  // React state controls loading UI and causes the necessary re-render.
  const [hasLoadedState, setHasLoadedState] = useState(false);

  const joinInApp = useJoinSession();
  const { liveMap } = useIncomingCall();

  const loadClientReviews = useCallback(async (uid, completedList = []) => {
    if (!uid || !Array.isArray(completedList) || completedList.length === 0) {
      return;
    }

    const ids = completedList.map((apt) => apt?.id).filter(Boolean);

    if (ids.length === 0) return;

    const { data, error } = await supabase
      .from("appointment_reviews")
      .select("appointment_id, rating, feedback_text, created_at")
      .eq("reviewer_id", uid)
      .eq("reviewer_role", "client")
      .in("appointment_id", ids);

    if (error || !Array.isArray(data)) return;

    setReviewsByAppointmentId((prev) => {
      const next = { ...prev };

      for (const row of data) {
        if (row?.appointment_id) {
          next[row.appointment_id] = row;
        }
      }

      return next;
    });
  }, []);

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

          loadClientReviews(auth.userId, cached.data.completed || []);
        }

        unsubList = subscribeAppointmentScope(
          APPOINTMENT_SCOPES.LIST,
          (payload) => {
            if (!active) return;

            if (!payload?.userId || payload.userId === auth.userId) {
              const nextData = payload?.data || EMPTY_GROUPS;

              setGrouped(nextData);

              loadClientReviews(auth.userId, nextData.completed || []);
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
    })().catch((error) => {
      console.error("Appointment initialization failed:", error);
    });

    return () => {
      active = false;
      unsubList();
      unsubModal();
      detachLive();
    };
  }, [loadClientReviews]);

  const runSync = useCallback(
    async ({ showSpinner = false } = {}) => {
      try {
        if (showSpinner && !hasLoaded.current) {
          setLoading(true);
        }

        const res = await syncAppointmentsData({
          preferredUserId: userId,
          liveMap,
        });

        const resolvedUid = res?.userId || userId;

        if (res?.userId) {
          setUserId(res.userId);
        }

        const nextGroups = res?.results?.[APPOINTMENT_SCOPES.LIST]?.data;

        if (nextGroups) {
          setGrouped(nextGroups);

          await loadClientReviews(resolvedUid, nextGroups.completed || []);
        }

        // Update both the internal flag and the UI state.
        hasLoaded.current = true;
        setHasLoadedState(true);
      } catch (err) {
        console.error("Error syncing appointments:", err);

        Alert.alert("Couldn't load appointments", "Pull down to try again.");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [userId, liveMap, loadClientReviews],
  );

  useFocusEffect(
    useCallback(() => {
      runSync({
        showSpinner: !hasLoaded.current,
      });
    }, [runSync]),
  );

  const onRefresh = useCallback(() => {
    setRefreshing(true);

    runSync({
      showSpinner: false,
    });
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
    if (!isUpcomingCallActive(item, liveMap)) {
      Alert.alert(
        "Call Not Started",
        "The counselor has not started this session yet. You can join once the counselor starts the call.",
      );

      return;
    }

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
    setRescheduleSession(item);
  };

  const handleBookAgain = (item) => {
    router.push({
      pathname: "/appointments/newAppointments",
      params: {
        counselorId: item.raw?.counselor_id,
      },
    });
  };

  const handleLeaveReview = async (item) => {
    setReviewSession(item);

    const {
      data: { user },
    } = await supabase.auth.getUser();

    const uid = user?.id || userId;

    if (!uid || !item?.id) return;

    const { data } = await supabase
      .from("appointment_reviews")
      .select("appointment_id, rating, feedback_text, created_at")
      .eq("appointment_id", item.id)
      .eq("reviewer_id", uid)
      .eq("reviewer_role", "client")
      .maybeSingle();

    if (data) {
      setReviewsByAppointmentId((prev) => ({
        ...prev,
        [item.id]: data,
      }));
    }
  };

  const handleSubmitReview = async ({ rating, feedback_text }) => {
    if (!reviewSession) return;

    if (reviewsByAppointmentId[reviewSession.id]) return;

    setSubmittingReview(true);

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        Alert.alert("Sign in required", "Please sign in to submit a review.");

        return;
      }

      const normalizedRating = Math.max(
        1,
        Math.min(5, Math.round(Number(rating) * 2) / 2),
      );

      const payload = {
        appointment_id: reviewSession.id,
        reviewer_id: user.id,
        reviewer_role: "client",
        rating: normalizedRating,
        feedback_text: feedback_text || null,
      };

      const { data, error } = await supabase
        .from("appointment_reviews")
        .insert([payload])
        .select("appointment_id, rating, feedback_text, created_at")
        .single();

      if (error) {
        if (error.code === "23505") {
          setReviewsByAppointmentId((prev) => ({
            ...prev,
            [reviewSession.id]: payload,
          }));

          return;
        }

        Alert.alert("Error", error.message || "Could not submit review.");

        return;
      }

      setReviewsByAppointmentId((prev) => ({
        ...prev,
        [reviewSession.id]: data || payload,
      }));

      runSync({
        showSpinner: false,
      });
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleRebook = (item) => {
    router.push({
      pathname: "/appointments/newAppointments",
      params: {
        counselorId: item.raw?.counselor_id,
      },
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
            loading={loading && !hasLoadedState}
          />

          {loading && !hasLoadedState ? (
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
                  liveMap={liveMap}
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
        liveMap={liveMap}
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
            setCancelSession(session);
          } else {
            handleBookAgain(session);
          }
        }}
      />

      <LeaveReviewModal
        visible={Boolean(reviewSession)}
        session={reviewSession}
        existingReview={
          reviewSession
            ? reviewsByAppointmentId[reviewSession.id] || null
            : null
        }
        submitting={submittingReview}
        onClose={() => !submittingReview && setReviewSession(null)}
        onSubmit={handleSubmitReview}
      />

      <RescheduleModal
        visible={Boolean(rescheduleSession)}
        session={rescheduleSession}
        onClose={() => setRescheduleSession(null)}
        onRescheduled={async () => {
          Alert.alert("Rescheduled", "Your appointment time has been updated.");

          await runSync({
            showSpinner: false,
          });
        }}
      />

      <CancelSessionModal
        visible={Boolean(cancelSession)}
        session={cancelSession}
        onClose={() => setCancelSession(null)}
        onCompleted={async ({ action }) => {
          if (action === "rescheduled") {
            Alert.alert(
              "Rescheduled",
              "Your appointment time has been updated.",
            );
          }

          await runSync({
            showSpinner: false,
          });
        }}
      />
    </SafeAreaView>
  );
}
