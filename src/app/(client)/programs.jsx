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
  Text
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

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
import UpcomingEventsSection from "../../components/client/resources/UpcomingEventsSection";
import {
  CATEGORIES,
  PROGRAMS as DEMO_PROGRAMS,
  LIBRARY_ITEMS,
} from "../../data/client/resources/resources";
import { resourcesStyles as styles } from "../../styles/(client)/programs";
import { pg } from "../../styles/(client)/programsUi";

export default function ProgramsScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const join = useJoinSession();
  const { session } = useCall();

  // Supabase enrollment state (kept for sync/refresh parity)
  const [enrolled, setEnrolled] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(false);

  // Resources hub filter state
  const [query, setQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");

  const hasLoaded = useRef(false);

  const normalizedQuery = query.trim().toLowerCase();
  const isVerticalLayout =
    selectedCategory !== "All" || normalizedQuery.length > 0;

  const fetchMyPrograms = useCallback(async () => {
    if (!user?.id) {
      setLoading(false);
      setRefreshing(false);
      return;
    }

    try {
      if (!hasLoaded.current) {
        setLoading(true);
      }
      setError(false);

      const { data, error: err } = await supabase
        .from("program_participants")
        .select(
          `
          id,
          status,
          created_at,
          program:program_id (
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
          )
        `,
        )
        .eq("client_id", user.id);

      if (err) throw err;

      const list = (data || [])
        .map((row) => ({
          program: Array.isArray(row.program) ? row.program[0] : row.program,
          status: row.status,
        }))
        .filter((r) => r.program);

      setEnrolled(list);
      hasLoaded.current = true;
    } catch (e) {
      console.error("Error fetching my programs:", e);
      setError(true);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user?.id]);

  useFocusEffect(
    useCallback(() => {
      fetchMyPrograms();
    }, [fetchMyPrograms]),
  );

  useProgramSync(user?.id, fetchMyPrograms);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchMyPrograms();
  }, [fetchMyPrograms]);

  const handleOpenAction = async (program) => {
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
        Alert.alert(
          "Unable to open link",
          "Could not open the external meeting link.",
        );
      }
      return;
    }

    if (type === "in_app_video" || type === "in_app_audio") {
      if (!program.id) return;

      await join({
        kind: "program",
        roomId: program.id,
        role: "client",
        peerName: program.title,
        subtitle: "Live program",
        video: type === "in_app_video",
      });
    }
  };

  const filteredDemoPrograms = useMemo(() => {
    if (!normalizedQuery) return DEMO_PROGRAMS;
    return DEMO_PROGRAMS.filter(
      (item) =>
        item.title.toLowerCase().includes(normalizedQuery) ||
        item.description.toLowerCase().includes(normalizedQuery) ||
        item.tag.toLowerCase().includes(normalizedQuery),
    );
  }, [normalizedQuery]);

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

  const showPrograms =
    selectedCategory === "All" || selectedCategory === "Programs";
  const showEvents =
    selectedCategory === "All" || selectedCategory === "Events";
  const showRegistrations =
    selectedCategory === "All" || selectedCategory === "Events";
  const showLibrary =
    selectedCategory === "All" ||
    selectedCategory === "Books & Materials" ||
    selectedCategory === "Audio & Video";

  const notifyAction = (title, message) => Alert.alert(title, message);

  // Reference enrolled/loading/error/handleOpenAction without rendering legacy cards
  const enrolledCount = enrolled.length;
  const activeEnrolledProgram =
    !loading && !error && enrolledCount > 0 ? enrolled[0].program : null;

  return (
    <SafeAreaView style={styles.screen} edges={["bottom"]}>
      <ResourcesHeader
        query={query}
        onChangeQuery={setQuery}
        categories={CATEGORIES}
        selectedCategory={selectedCategory}
        onSelectCategory={setSelectedCategory}
        onBack={() =>
          router.canGoBack() ? router.back() : router.replace("/(client)/home")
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
                { backgroundColor: "#15803D", alignSelf: "flex-start" },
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

          {showPrograms && (
            <OurProgramsSection
              programs={filteredDemoPrograms}
              vertical={isVerticalLayout}
              onSelectProgram={(item) =>
                activeEnrolledProgram && activeEnrolledProgram.id === item.id
                  ? handleOpenAction(activeEnrolledProgram)
                  : notifyAction(item.title, item.description)
              }
              onViewAll={() =>
                notifyAction("Programs", "Showing all mentorship programs.")
              }
            />
          )}

          {showEvents && (
            <UpcomingEventsSection
              onRegister={() =>
                notifyAction(
                  "Register",
                  "Registered for Building a Successful Career in the Digital Age.",
                )
              }
              onViewAll={() =>
                notifyAction("Events", "Showing all upcoming events.")
              }
            />
          )}

          {showRegistrations && (
            <MyRegistrationsSection
              onJoinSession={() =>
                notifyAction(
                  "Join Session",
                  "Joining Stress & Burnout Masterclass...",
                )
              }
              onAddToCalendar={() =>
                notifyAction(
                  "Calendar",
                  "Added Stress & Burnout Masterclass to calendar.",
                )
              }
              onViewAll={() =>
                notifyAction("Registrations", "Showing all registrations.")
              }
            />
          )}

          {showLibrary && (
            <ResourceLibrarySection
              items={filteredLibrary}
              vertical={isVerticalLayout}
              onSelectItem={(item) => notifyAction(item.title, item.priceLabel)}
              onViewAll={() =>
                notifyAction("Library", "Showing all library items.")
              }
            />
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
