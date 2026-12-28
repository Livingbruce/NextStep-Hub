import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import { Component, useCallback, useEffect, useRef, useState } from "react";
import {
  Animated,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import Reanimated, { FadeInDown } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";

import { checkAppointmentReminders } from "../../../libs/appointmentsReminder";
import {
  attachDashboardLiveSync,
  DASHBOARD_SCOPES,
  syncDashboardData,
  verifyDashboardAuth,
} from "../../../libs/dashboardSync";
import useJoinSession from "../../components/call/useJoinSession";
import ActiveCall from "../../components/client/activeCall";
import CancelSessionModal from "../../components/client/appointments/CancelSessionModal";
import SessionInfoModal from "../../components/client/appointments/SessionInfoModal";
import EventCard from "../../components/client/home/EventCard";
import SessionCard from "../../components/client/home/sessionCard";
import ProfileIcon from "../../components/client/profileIcon";
import Shortcut from "../../components/client/shortcut";
import Slides from "../../components/client/slides";
import { PALETTE, styles } from "../../styles/(client)/home.styles";
import { useAuth } from "../_layout";

class WidgetErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    console.error(
      `[WidgetErrorBoundary:${this.props.name || "Widget"}]`,
      error,
      info?.componentStack,
    );
  }

  handleRetry = () => {
    this.setState({ hasError: false });
  };

  render() {
    if (this.state.hasError) {
      if (this.props.silentOnError) return null;

      return (
        <View style={boundaryStyles.fallbackCard}>
          <Ionicons
            name="alert-circle-outline"
            size={18}
            color={PALETTE.mutedText}
          />
          <View style={boundaryStyles.textGroup}>
            <Text style={boundaryStyles.title}>
              {this.props.fallbackTitle || "Couldn't load this section"}
            </Text>
            <Text style={boundaryStyles.subtitle}>
              {this.props.fallbackMessage ||
                "Something went wrong displaying this card."}
            </Text>
          </View>
          <TouchableOpacity
            style={boundaryStyles.retryBtn}
            onPress={this.handleRetry}
            activeOpacity={0.8}
          >
            <Text style={boundaryStyles.retryText}>Retry</Text>
          </TouchableOpacity>
        </View>
      );
    }

    return this.props.children;
  }
}

const boundaryStyles = StyleSheet.create({
  fallbackCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: "#FBF9F6",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#E6E2DA",
    padding: 12,
  },
  textGroup: { flex: 1, gap: 2 },
  title: { fontSize: 13, fontWeight: "700", color: "#2D264B" },
  subtitle: { fontSize: 11.5, color: "#5A5475" },
  retryBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: "#E5F2EE",
  },
  retryText: { fontSize: 11.5, fontWeight: "700", color: "#2E7D6B" },
  offlinePill: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: "#FEF3C7",
    borderWidth: 1,
    borderColor: "#FDE68A",
    marginBottom: 8,
  },
  offlineText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#92400E",
  },
});

export default function ClientDashboard() {
  const { user, logout } = useAuth();
  const router = useRouter();

  const [verifiedUid, setVerifiedUid] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [refreshTick, setRefreshTick] = useState(0);

  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [callPromptOpen, setCallPromptOpen] = useState(false);

  const [selectedSession, setSelectedSession] = useState(null);
  const [infoModalOpen, setInfoModalOpen] = useState(false);
  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [liveSessionMap, setLiveSessionMap] = useState({});

  const [expandAnim] = useState(() => new Animated.Value(0));
  const inputRef = useRef(null);
  const joinInApp = useJoinSession();

  const fallbackUid = user?.id || null;
  const activeUid = verifiedUid || fallbackUid;
  const fallbackName =
    user?.full_name ||
    [user?.first_name, user?.surname].filter(Boolean).join(" ") ||
    "Client";

  const resolveActiveUid = useCallback(async () => {
    const auth = await verifyDashboardAuth(fallbackUid);
    if (auth.userId) {
      setVerifiedUid(auth.userId);
      return auth.userId;
    }
    // Offline or transient auth check failure: keep cached session UID
    if (fallbackUid) {
      setVerifiedUid(fallbackUid);
      return fallbackUid;
    }
    setVerifiedUid(null);
    return null;
  }, [fallbackUid]);

  const syncDashboard = useCallback(
    async ({ refreshCards = false, scopes = null } = {}) => {
      try {
        const uid = await resolveActiveUid();
        if (!uid) return;

        await syncDashboardData({
          preferredUserId: uid,
          scopes,
          fallbackName,
        });

        if (refreshCards) {
          setRefreshTick((prev) => prev + 1);
        }
      } finally {
        setRefreshing(false);
      }
    },
    [resolveActiveUid, fallbackName],
  );

  // Unified live sync across profiles, appointments, program_participants, and programs
  useEffect(() => {
    if (!activeUid) return undefined;

    return attachDashboardLiveSync(activeUid, () => {
      setRefreshTick((prev) => prev + 1);
    });
  }, [activeUid]);

  useFocusEffect(
    useCallback(() => {
      const timer = setTimeout(() => {
        syncDashboard({ refreshCards: false });

        Promise.resolve(checkAppointmentReminders()).catch((error) => {
          console.error("Reminder check failed:", error);
        });
      }, 180);

      return () => clearTimeout(timer);
    }, [syncDashboard]),
  );

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    syncDashboard({ refreshCards: true });
  }, [syncDashboard]);

  const joinSession = (session) =>
    joinInApp({
      appointmentId: session?.raw?.id || session?.id,
      role: "client",
      peerName: session?.counselorFullName
        ? `Counselor ${session.counselorFullName}`
        : session?.counselorFirstName
          ? `Counselor ${session.counselorFirstName}`
          : session?.counselorName
            ? `Counselor ${session.counselorName}`
            : "Your counselor",
      subtitle: `${session?.consultationType || session?.type || "Counseling"} session`,
      video: Boolean(session?.isVirtual ?? session?.mode === "video"),
    });

  const handleSlideAction = (slide) => {
    if (slide.actionKey === "book_session") {
      router.push("/appointment");
    } else if (slide.actionKey === "find_mentor") {
      router.push("/appointment");
    } else if (slide.actionKey === "explore_programs") {
      router.push("/programs");
    }
  };

  const toggleSearch = () => {
    if (!searchOpen) {
      setSearchOpen(true);
      Animated.spring(expandAnim, {
        toValue: 1,
        useNativeDriver: false,
        friction: 9,
        tension: 95,
      }).start(() => inputRef.current?.focus());
    } else {
      inputRef.current?.blur();
      Animated.timing(expandAnim, {
        toValue: 0,
        duration: 180,
        useNativeDriver: false,
      }).start(() => {
        setSearchQuery("");
        setSearchOpen(false);
      });
    }
  };

  const dropdownHeight = expandAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 56],
  });

  const dropdownOpacity = expandAnim.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0, 0.4, 1],
  });

  return (
    <SafeAreaView style={styles.screen} edges={["top"]}>
      <WidgetErrorBoundary name="ActiveCall" silentOnError>
        <ActiveCall
          visible={callPromptOpen}
          userId={activeUid}
          onClose={() => setCallPromptOpen(false)}
        />
      </WidgetErrorBoundary>

      <WidgetErrorBoundary name="SessionInfoModal" silentOnError>
        <SessionInfoModal
          visible={infoModalOpen}
          session={selectedSession}
          userId={activeUid}
          liveMap={liveSessionMap}
          onClose={() => setInfoModalOpen(false)}
          onPrimaryPress={(sessionObj) => {
            setInfoModalOpen(false);
            joinSession(sessionObj);
          }}
          onSecondaryPress={(sessionObj) => {
            setInfoModalOpen(false);
            setSelectedSession(sessionObj);
            setCancelModalOpen(true);
          }}
        />
      </WidgetErrorBoundary>

      <WidgetErrorBoundary name="CancelSessionModal" silentOnError>
        <CancelSessionModal
          visible={cancelModalOpen}
          session={selectedSession}
          onClose={() => setCancelModalOpen(false)}
          onCompleted={async () => {
            setSelectedSession(null);
            setLiveSessionMap({});
            await syncDashboard({
              refreshCards: true,
              scopes: [DASHBOARD_SCOPES.SESSION, DASHBOARD_SCOPES.ACTIVE_CALL],
            });
          }}
        />
      </WidgetErrorBoundary>

      <View style={styles.headerWrapper}>
        <View style={styles.headerInner}>
          <View style={styles.headerRow}>
            <WidgetErrorBoundary
              name="ProfileIcon"
              fallbackTitle="Profile unavailable"
              fallbackMessage="Tap to open your profile."
            >
              <ProfileIcon
                userId={activeUid}
                fallbackName={fallbackName}
                onProfilePress={() => router.push("/profile")}
                onSettingsPress={() => router.push("/profile")}
                onLogoutPress={logout}
              />
            </WidgetErrorBoundary>

            <View style={styles.actionsGroup}>
              <TouchableOpacity
                style={[
                  styles.circleButton,
                  searchOpen && styles.circleButtonActive,
                ]}
                onPress={toggleSearch}
                activeOpacity={0.8}
              >
                <Ionicons
                  name={searchOpen ? "close" : "search-outline"}
                  size={19}
                  color={PALETTE.support}
                />
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.circleButton}
                onPress={() => router.push("/notifications")}
                activeOpacity={0.8}
              >
                <Ionicons
                  name="notifications-outline"
                  size={19}
                  color={PALETTE.support}
                />
                <View style={styles.notificationDot} />
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </View>

      {searchOpen && (
        <Animated.View
          style={[
            styles.searchDropdownWrapper,
            { height: dropdownHeight, opacity: dropdownOpacity },
          ]}
        >
          <View style={styles.searchBarContainer}>
            <Ionicons
              name="search-outline"
              size={18}
              color={PALETTE.mutedText}
            />
            <TextInput
              ref={inputRef}
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Search programs, counselors, sessions..."
              placeholderTextColor={PALETTE.mutedText}
              style={styles.searchInput}
              returnKeyType="search"
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity
                onPress={() => setSearchQuery("")}
                style={styles.clearTextBtn}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Ionicons
                  name="close-circle"
                  size={17}
                  color={PALETTE.mutedText}
                />
              </TouchableOpacity>
            )}
          </View>
        </Animated.View>
      )}

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={PALETTE.accent}
          />
        }
      >
        <View style={styles.contentInner}>
          {user?.offline ? (
            <View style={boundaryStyles.offlinePill}>
              <Ionicons
                name="cloud-offline-outline"
                size={13}
                color="#92400E"
              />
              <Text style={boundaryStyles.offlineText}>
                Offline mode · showing cached data
              </Text>
            </View>
          ) : null}

          <WidgetErrorBoundary name="Slides" silentOnError>
            <Reanimated.View entering={FadeInDown.duration(350)}>
              <Slides onActionPress={handleSlideAction} />
            </Reanimated.View>
          </WidgetErrorBoundary>

          <WidgetErrorBoundary
            name="Shortcut"
            fallbackTitle="Quick actions unavailable"
            fallbackMessage="Could not load shortcuts."
          >
            <Reanimated.View entering={FadeInDown.delay(80).duration(350)}>
              <Shortcut onOpenJoinCall={() => setCallPromptOpen(true)} />
            </Reanimated.View>
          </WidgetErrorBoundary>

          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Upcoming Session</Text>
              <TouchableOpacity
                style={styles.viewAllBtn}
                onPress={() => router.push("/appointment")}
                activeOpacity={0.75}
                hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
              >
                <Text style={styles.viewAllText}>View All</Text>
                <Ionicons
                  name="arrow-forward"
                  size={14}
                  color={PALETTE.accent}
                />
              </TouchableOpacity>
            </View>

            <WidgetErrorBoundary
              name="SessionCard"
              fallbackTitle="Session card unavailable"
              fallbackMessage="Could not render your upcoming session right now."
            >
              <SessionCard
                userId={activeUid}
                refreshTrigger={refreshTick}
                onPress={(sessionObj) => {
                  setSelectedSession(sessionObj);
                  setInfoModalOpen(true);
                }}
                onJoin={(sessionObj) => joinSession(sessionObj)}
              />
            </WidgetErrorBoundary>
          </View>

          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Upcoming Programs</Text>
              <TouchableOpacity
                style={styles.viewAllBtn}
                onPress={() => router.push("/programs")}
                activeOpacity={0.75}
                hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
              >
                <Text style={styles.viewAllText}>View All</Text>
                <Ionicons
                  name="arrow-forward"
                  size={14}
                  color={PALETTE.accent}
                />
              </TouchableOpacity>
            </View>

            <WidgetErrorBoundary
              name="EventCard"
              fallbackTitle="Programs unavailable"
              fallbackMessage="Could not render upcoming programs right now."
            >
              <EventCard
                userId={activeUid}
                searchQuery={searchQuery}
                refreshTrigger={refreshTick}
              />
            </WidgetErrorBoundary>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
