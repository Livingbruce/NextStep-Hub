import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useMemo, useRef, useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Linking,
  Platform,
  RefreshControl,
  ScrollView,
  Text,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { openInGoogleCalendar } from "../../../libs/googleCalendar";
import { supabase } from "../../../libs/supabase";
import { useCall } from "../../context/CallContext";
import useProgramSync from "../../hooks/useProgramSync";
import { useAuth } from "../_layout";

import useJoinSession from "../../components/call/useJoinSession";
import PressableScale from "../../components/client/appointments/PressableScale";

import MyRegistrationsSection from "../../components/client/resources/MyRegistrationsSection";
import OurProgramsSection from "../../components/client/resources/OurProgramsSection";
import ResourceLibrarySection from "../../components/client/resources/ResourceLibrarySection";
import ResourcesHeader from "../../components/client/resources/ResourcesHeader";
import {
  SectionErrorBoundary,
  SectionErrorCard,
  SkeletonBlock,
} from "../../components/client/resources/SectionGuard";
import UpcomingEventsSection from "../../components/client/resources/UpcomingEventsSection";
import { isProgramOver } from "../../components/counselor/programs/schedule";
import {
  CATEGORIES,
  PROGRAMS as DEMO_PROGRAMS,
  LIBRARY_ITEMS,
} from "../../data/client/resources/resources";
import { resourcesStyles as styles } from "../../styles/(client)/programs";
import { pg } from "../../styles/(client)/programsUi";

const PROGRAM_SELECT = `
  id,
  title,
  description,
  category,
  starts_at,
  ends_at,
  total_days,
  schedule,
  call_status,
  location_type,
  location_details,
  is_paid,
  amount,
  currency,
  poster_url
`;

function isActiveOrUpcomingProgram(program, nowMs = Date.now()) {
  if (!program) return false;
  if (program.call_status === "ended") return false;

  try {
    if (isProgramOver(program, nowMs)) return false;
  } catch {
    const endRef = program.ends_at || program.starts_at;

    if (endRef) {
      const endMs = new Date(endRef).getTime();

      if (!Number.isNaN(endMs) && endMs < nowMs) {
        return false;
      }
    }
  }

  return true;
}

export default function ProgramsScreen() {
  const router = useRouter();
  const { user } = useAuth();

  // Extract the user ID as a primitive value.
  // This keeps React Compiler's inferred and declared dependencies aligned.
  const userId = user?.id;

  const join = useJoinSession();
  const { session } = useCall();

  // Registered participants (from program_participants)
  const [enrolled, setEnrolled] = useState([]);
  const [enrolledLoading, setEnrolledLoading] = useState(true);
  const [enrolledError, setEnrolledError] = useState(null);

  // Available upcoming/ongoing programs & events (from programs)
  const [catalogEvents, setCatalogEvents] = useState([]);
  const [eventsLoading, setEventsLoading] = useState(true);
  const [eventsError, setEventsError] = useState(null);
  const [registeringId, setRegisteringId] = useState(null);

  // Library state
  const [libraryLoading, setLibraryLoading] = useState(true);
  const [libraryError, setLibraryError] = useState(null);

  const [refreshing, setRefreshing] = useState(false);
  const [query, setQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");

  const hasLoadedEnrolled = useRef(false);
  const hasLoadedEvents = useRef(false);

  const normalizedQuery = query.trim().toLowerCase();

  const isVerticalLayout =
    selectedCategory !== "All" || normalizedQuery.length > 0;

  const fetchMyRegistrations = useCallback(async () => {
    if (!userId) {
      setEnrolled([]);
      setEnrolledLoading(false);
      return;
    }

    try {
      if (!hasLoadedEnrolled.current) {
        setEnrolledLoading(true);
      }

      setEnrolledError(null);

      const { data, error: err } = await supabase
        .from("program_participants")
        .select(
          `
          id,
          status,
          created_at,
          program:program_id (
            ${PROGRAM_SELECT}
          )
        `,
        )
        .eq("client_id", userId);

      if (err) throw err;

      const nowMs = Date.now();

      const list = (data || [])
        .map((row) => ({
          id: row.id,
          program: Array.isArray(row.program) ? row.program[0] : row.program,
          status: row.status,
          createdAt: row.created_at,
        }))
        .filter((r) => isActiveOrUpcomingProgram(r.program, nowMs));

      setEnrolled(list);
      hasLoadedEnrolled.current = true;
    } catch (e) {
      console.error("Error fetching program participants:", e);

      setEnrolledError(e?.message || "Couldn't load your registrations.");
    } finally {
      setEnrolledLoading(false);
    }
  }, [userId]);

  const fetchAvailableEvents = useCallback(async () => {
    try {
      if (!hasLoadedEvents.current) {
        setEventsLoading(true);
      }

      setEventsError(null);

      const { data, error: err } = await supabase
        .from("programs")
        .select(PROGRAM_SELECT)
        .order("starts_at", { ascending: true });

      if (err) throw err;

      const nowMs = Date.now();

      const activeList = (Array.isArray(data) ? data : []).filter((ev) =>
        isActiveOrUpcomingProgram(ev, nowMs),
      );

      setCatalogEvents(activeList);
      hasLoadedEvents.current = true;
    } catch (e) {
      console.error("Error fetching programs for events:", e);

      setEventsError(e?.message || "Couldn't load upcoming events.");
    } finally {
      setEventsLoading(false);
    }
  }, []);

  const fetchLibraryData = useCallback(async () => {
    try {
      setLibraryLoading(true);
      setLibraryError(null);

      if (!Array.isArray(LIBRARY_ITEMS)) {
        throw new Error("Library catalog unavailable.");
      }
    } catch (e) {
      setLibraryError(e?.message || "Couldn't load resource library.");
    } finally {
      setLibraryLoading(false);
    }
  }, []);

  const syncAll = useCallback(async () => {
    await Promise.all([
      fetchMyRegistrations(),
      fetchAvailableEvents(),
      fetchLibraryData(),
    ]);

    setRefreshing(false);
  }, [fetchMyRegistrations, fetchAvailableEvents, fetchLibraryData]);

  useFocusEffect(
    useCallback(() => {
      syncAll();
    }, [syncAll]),
  );

  useProgramSync(userId, fetchMyRegistrations);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    syncAll();
  }, [syncAll]);

  const openRegProgram = useCallback(
    (program) => {
      if (!program?.id) return;

      router.push({
        pathname: "programs/regPrograms",
        params: { programId: program.id },
      });
    },
    [router],
  );

  const handleRegister = async (programItem) => {
    if (!programItem?.id) return;

    if (!userId) {
      Alert.alert("Sign in required", "Please sign in to register.");
      return;
    }

    if (programItem.is_paid) {
      openRegProgram(programItem);
      return;
    }

    try {
      setRegisteringId(programItem.id);

      const { error: insertErr } = await supabase
        .from("program_participants")
        .upsert(
          {
            program_id: programItem.id,
            client_id: userId,
            status: "registered",
          },
          { onConflict: "program_id,client_id" },
        );

      if (insertErr) throw insertErr;

      await fetchMyRegistrations();

      Alert.alert(
        "Registered",
        `You are registered for "${programItem.title}".`,
      );
    } catch (e) {
      console.error("Registration failed:", e);

      Alert.alert(
        "Registration failed",
        e?.message || "Could not complete registration.",
      );
    } finally {
      setRegisteringId(null);
    }
  };

  async function handleOpenAction(program) {
    if (!program) return;

    const type = program.location_type;
    const details = program.location_details;

    if (type === "physical") {
      Alert.alert(
        "Venue details",
        details || "The venue has not been provided yet.",
      );
      return;
    }

    if (type === "virtual") {
      if (!details) {
        Alert.alert(
          "Meeting link unavailable",
          "The counselor has not added a meeting link yet.",
        );
        return;
      }

      const url = /^https?:\/\//i.test(details)
        ? details
        : `https://${details}`;

      try {
        await Linking.openURL(url);
      } catch {
        Alert.alert("Unable to open link", "Could not open the meeting link.");
      }

      return;
    }

    if (type === "in_app_video" || type === "in_app_audio") {
      await join({
        kind: "program",
        roomId: program.id,
        role: "client",
        peerName: program.title,
        subtitle: "Live program",
        video: type === "in_app_video",
      });
    }
  }

  const registeredProgramIds = useMemo(
    () => enrolled.map((r) => r.program?.id).filter(Boolean),
    [enrolled],
  );

  const catalogById = useMemo(() => {
    const map = new Map();

    catalogEvents.forEach((ev) => {
      if (ev?.id) {
        map.set(ev.id, ev);
      }
    });

    return map;
  }, [catalogEvents]);

  const enrolledById = useMemo(() => {
    const map = new Map();

    enrolled.forEach((r) => {
      if (r.program?.id) {
        map.set(r.program.id, r.program);
      }
    });

    return map;
  }, [enrolled]);

  const filteredDemoPrograms = useMemo(() => {
    if (!normalizedQuery) return DEMO_PROGRAMS;

    return DEMO_PROGRAMS.filter(
      (item) =>
        item.title.toLowerCase().includes(normalizedQuery) ||
        item.description.toLowerCase().includes(normalizedQuery) ||
        item.tag.toLowerCase().includes(normalizedQuery),
    );
  }, [normalizedQuery]);

  const filteredEvents = useMemo(() => {
    if (!normalizedQuery) return catalogEvents;

    return catalogEvents.filter(
      (ev) =>
        (ev.title || "").toLowerCase().includes(normalizedQuery) ||
        (ev.description || "").toLowerCase().includes(normalizedQuery) ||
        (ev.category || "").toLowerCase().includes(normalizedQuery),
    );
  }, [catalogEvents, normalizedQuery]);

  const filteredLibrary = useMemo(() => {
    return LIBRARY_ITEMS.filter((item) => {
      const matchesCategory =
        selectedCategory === "All" ||
        (selectedCategory === "Books & Materials" && item.type === "book") ||
        (selectedCategory === "Audio & Video" &&
          (item.type === "audio" || item.type === "video"));

      const matchesQuery =
        !normalizedQuery ||
        item.title.toLowerCase().includes(normalizedQuery) ||
        item.badge.toLowerCase().includes(normalizedQuery);

      return matchesCategory && matchesQuery;
    });
  }, [selectedCategory, normalizedQuery]);

  const showProgramsTab =
    selectedCategory === "All" || selectedCategory === "Programs";

  const showEventsTab =
    selectedCategory === "All" || selectedCategory === "Events";

  const showRegistrationsTab =
    selectedCategory === "All" || selectedCategory === "Events";

  const showLibraryTab =
    selectedCategory === "All" ||
    selectedCategory === "Books & Materials" ||
    selectedCategory === "Audio & Video";

  const isEventsFocused =
    selectedCategory === "Events" || normalizedQuery.length > 0;

  const shouldRenderEventsSection =
    showEventsTab &&
    (eventsLoading ||
      Boolean(eventsError) ||
      filteredEvents.length > 0 ||
      isEventsFocused);

  const shouldRenderRegistrationsSection =
    showRegistrationsTab &&
    (enrolledLoading || Boolean(enrolledError) || enrolled.length > 0);

  const notifyAction = (title, message) => Alert.alert(title, message);

  return (
    <SafeAreaView style={styles.screen} edges={["bottom"]}>
      <ResourcesHeader
        query={query}
        onChangeQuery={setQuery}
        categories={CATEGORIES}
        selectedCategory={selectedCategory}
        onSelectCategory={setSelectedCategory}
        onBack={() =>
          router.canGoBack() ? router.back() : router.replace("/(client)")
        }
        onOpenNotifications={() =>
          notifyAction("Notifications", "No new resource alerts.")
        }
        onOpenSettings={() => notifyAction("Settings", "Resource preferences.")}
      />

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 20}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[styles.scrollContent, { gap: 18 }]}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor="#2E7D6B"
              colors={["#2E7D6B"]}
            />
          }
        >
          {session?.roomId ? (
            <PressableScale
              haptic
              style={[
                pg.action,
                {
                  backgroundColor: "#15803D",
                  alignSelf: "flex-start",
                },
              ]}
              onPress={() =>
                join({
                  kind: "program",
                  roomId: session.roomId,
                  role: "client",
                  peerName: session.peerName || "Live program",
                  subtitle: "Rejoin live session",
                  video: Boolean(session.video),
                })
              }
            >
              <Ionicons name="videocam" size={15} color="#FFFFFF" />

              <Text style={pg.actionText}>Resume live session</Text>
            </PressableScale>
          ) : null}

          {showProgramsTab && (
            <SectionErrorBoundary
              name="OurProgramsSection"
              title="Our Programs unavailable"
              onRetry={fetchMyRegistrations}
            >
              {enrolledLoading ? (
                <SkeletonBlock
                  style={{
                    height: 180,
                    borderRadius: 16,
                  }}
                />
              ) : enrolledError ? (
                <SectionErrorCard
                  title="Couldn't sync program enrollments"
                  message={enrolledError}
                  onRetry={fetchMyRegistrations}
                />
              ) : (
                <OurProgramsSection
                  programs={filteredDemoPrograms}
                  vertical={isVerticalLayout}
                  onSelectProgram={(item) => {
                    const matched =
                      enrolledById.get(item.id) || catalogById.get(item.id);

                    if (matched) {
                      openRegProgram(matched);
                    } else {
                      notifyAction(item.title, item.description);
                    }
                  }}
                  onViewAll={() =>
                    notifyAction("Programs", "Showing all mentorship programs.")
                  }
                />
              )}
            </SectionErrorBoundary>
          )}

          {shouldRenderEventsSection && (
            <UpcomingEventsSection
              events={filteredEvents}
              registeredProgramIds={registeredProgramIds}
              registeringId={registeringId}
              loading={eventsLoading}
              error={eventsError}
              emptyMessage="There are no available upcoming events, check again later."
              onRetry={fetchAvailableEvents}
              onSelectEvent={openRegProgram}
              onRegister={handleRegister}
              onAddToCalendar={(ev) => openInGoogleCalendar(ev)}
              onViewAll={() =>
                notifyAction("Events", "Showing all upcoming events.")
              }
            />
          )}

          {shouldRenderRegistrationsSection && (
            <MyRegistrationsSection
              items={enrolled}
              loading={enrolledLoading}
              error={enrolledError}
              onRetry={fetchMyRegistrations}
              onSelectRegistration={openRegProgram}
              onJoinSession={(prog) => handleOpenAction(prog)}
              onAddToCalendar={(prog) => openInGoogleCalendar(prog)}
              onViewAll={() =>
                notifyAction("Registrations", "Showing all registrations.")
              }
            />
          )}

          {showLibraryTab && (
            <SectionErrorBoundary
              name="ResourceLibrarySection"
              title="Resource Library unavailable"
              onRetry={fetchLibraryData}
            >
              {libraryLoading ? (
                <SkeletonBlock
                  style={{
                    height: 180,
                    borderRadius: 16,
                  }}
                />
              ) : libraryError ? (
                <SectionErrorCard
                  title="Couldn't load library"
                  message={libraryError}
                  onRetry={fetchLibraryData}
                />
              ) : (
                <ResourceLibrarySection
                  items={filteredLibrary}
                  vertical={isVerticalLayout}
                  onSelectItem={(item) =>
                    notifyAction(item.title, item.priceLabel)
                  }
                  onViewAll={() =>
                    notifyAction("Library", "Showing all library items.")
                  }
                />
              )}
            </SectionErrorBoundary>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
