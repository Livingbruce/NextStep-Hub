import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Alert,
  Animated,
  RefreshControl,
  View,
  useWindowDimensions,
} from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { supabase } from "../../../libs/supabase";
import { getNavClearance } from "../../components/client/FloatingNav";
import QuickActionsGrid from "../../components/client/profile/actions";
import AvatarManagerModal from "../../components/client/profile/AvatarManagerModal";
import ProfileHeader, {
  ProfileHeaderBg,
  ProfileTopBar,
} from "../../components/client/profile/header";
import WellnessStreak from "../../components/client/profile/streak";
import UserGrowth from "../../components/client/profile/userGrowth";
import { PROFILE_PALETTE, screenStyles } from "../../styles/(client)/Profile";

const TRACKED = [
  ["phoneNo", "your phone number"],
  ["gender", "your gender"],
  ["age", "your age"],
  ["county", "your county"],
  ["relationshipStatus", "your relationship status"],
  ["religion", "your religion"],
  ["emergencyPhone", "an emergency contact"],
  ["emergencyRelationship", "your emergency contact's relationship to you"],
];

const EMPTY = {
  id: null,
  email: "",
  createdAt: null,
  firstName: "",
  middleName: "",
  surname: "",
  fullName: "",
  phoneNo: "",
  gender: "",
  age: "",
  county: "",
  relationshipStatus: "",
  religion: "",
  emergencyPhone: "",
  emergencyRelationship: "",
  profileImageUri: null,
};

function getInitials(fullName, firstName, surname, email) {
  const f = firstName?.trim()?.charAt(0)?.toUpperCase() || "";
  const l = surname?.trim()?.charAt(0)?.toUpperCase() || "";
  if (f || l) return `${f}${l}`;
  const parts = String(fullName || email || "C")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }
  return (parts[0]?.[0] || "C").toUpperCase();
}

function formatMemberSince(isoDate) {
  if (!isoDate) return "Member";
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return "Member";
  return `Client since ${parsed.toLocaleDateString("en-US", {
    month: "short",
    year: "numeric",
  })}`;
}

export default function ProfileScreen() {
  const router = useRouter();
  const scrollY = useRef(new Animated.Value(0)).current;
  const [scrolled, setScrolled] = useState(false);

  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const bottomClearance = getNavClearance(width, insets.bottom, true);

  const [profile, setProfile] = useState(EMPTY);
  const [sessionsCompleted, setSessionsCompleted] = useState(0);
  const [programsEnrolled] = useState(0);
  const [streakDays, setStreakDays] = useState(0);

  const [headerLoading, setHeaderLoading] = useState(true);
  const [headerError, setHeaderError] = useState(null);

  const [growthLoading, setGrowthLoading] = useState(true);
  const [growthError, setGrowthError] = useState(null);

  const [actionsLoading, setActionsLoading] = useState(true);
  const [actionsError, setActionsError] = useState(null);

  const [streakLoading, setStreakLoading] = useState(true);
  const [streakError, setStreakError] = useState(null);

  const [refreshing, setRefreshing] = useState(false);
  const [imageError, setImageError] = useState(false);

  const [avatarModalVisible, setAvatarModalVisible] = useState(false);
  const [avatarModalMode, setAvatarModalMode] = useState("picker");

  const getAuthedUser = useCallback(async () => {
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();
    if (error || !user) {
      router.replace("/(auth)/landing");
      return null;
    }
    return user;
  }, [router]);

  const fetchHeader = useCallback(async () => {
    setHeaderLoading(true);
    setGrowthLoading(true);
    setHeaderError(null);
    setGrowthError(null);

    try {
      const user = await getAuthedUser();
      if (!user) return;

      const { data: db, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .single();

      if (error || !db) throw new Error("Couldn't load profile details.");
      if (db.role && db.role.toLowerCase() !== "client") {
        throw new Error("This profile page is only available to clients.");
      }

      const next = {
        id: db.id,
        email: user.email || db.email || "",
        createdAt: db.created_at || user.created_at || null,
        firstName: db.first_name || "",
        middleName: db.middle_name || "",
        surname: db.surname || "",
        fullName:
          db.full_name ||
          [db.first_name, db.middle_name, db.surname].filter(Boolean).join(" "),
        phoneNo: db.phone_no || "",
        gender: db.gender || "",
        age: db.age !== null && db.age !== undefined ? String(db.age) : "",
        county: db.county || "",
        relationshipStatus: db.relationship_status || "",
        religion: db.religion || "",
        emergencyPhone: db.emergency_phone || "",
        emergencyRelationship: db.emergency_relationship || "",
        profileImageUri: db.avatar_url || null,
      };

      setProfile(next);
      setImageError(false);
    } catch (err) {
      const msg = err?.message || "Pull to retry.";
      setHeaderError(msg);
      setGrowthError(msg);
    } finally {
      setHeaderLoading(false);
      setGrowthLoading(false);
    }
  }, [getAuthedUser]);

  const fetchActionsStats = useCallback(async () => {
    setActionsLoading(true);
    setActionsError(null);

    try {
      const user = await getAuthedUser();
      if (!user) return;

      const { count, error } = await supabase
        .from("appointments")
        .select("id", { count: "exact", head: true })
        .eq("client_id", user.id)
        .eq("status", "completed");

      if (error) throw error;
      setSessionsCompleted(count ?? 0);
    } catch (err) {
      setActionsError(err?.message || "Failed to load sessions.");
    } finally {
      setActionsLoading(false);
    }
  }, [getAuthedUser]);

  const fetchStreak = useCallback(async () => {
    setStreakLoading(true);
    setStreakError(null);

    try {
      const user = await getAuthedUser();
      if (!user) return;

      const { count, error } = await supabase
        .from("appointments")
        .select("id", { count: "exact", head: true })
        .eq("client_id", user.id)
        .eq("status", "completed");

      if (error) throw error;
      setStreakDays((count ?? 0) > 0 ? 5 : 1);
    } catch (err) {
      setStreakError("Couldn't sync streak");
    } finally {
      setStreakLoading(false);
    }
  }, [getAuthedUser]);

  const fetchAllSections = useCallback(async () => {
    await Promise.allSettled([
      fetchHeader(),
      fetchActionsStats(),
      fetchStreak(),
    ]);
    setRefreshing(false);
  }, [fetchHeader, fetchActionsStats, fetchStreak]);

  useEffect(() => {
    fetchAllSections();
  }, [fetchAllSections]);

  const completion = useMemo(() => {
    const missing = TRACKED.filter(
      ([key]) => !String(profile[key] || "").trim(),
    );
    const ratio = (TRACKED.length - missing.length) / TRACKED.length;
    const step = Math.max(1, Math.min(6, Math.round(ratio * 6) || 1));
    return {
      percent: Math.round(ratio * 100),
      ratio,
      step,
      hint: missing.length ? `Add ${missing[0][1]}` : "Profile complete",
    };
  }, [profile]);

  const headerProfile = useMemo(
    () => ({
      fullName: profile.fullName || "Client",
      initials: getInitials(
        profile.fullName,
        profile.firstName,
        profile.surname,
        profile.email,
      ),
      email: profile.email,
      memberSinceText: formatMemberSince(profile.createdAt),
      avatarUrl: !imageError ? profile.profileImageUri : null,
    }),
    [profile, imageError],
  );

  const stats = useMemo(() => {
    const missingCount = TRACKED.filter(
      ([key]) => !String(profile[key] || "").trim(),
    ).length;
    const ratio = (TRACKED.length - missingCount) / TRACKED.length;
    return {
      sessionsCompleted,
      programsEnrolled,
      activityScore:
        sessionsCompleted > 0 || ratio > 0
          ? `${(3.5 + ratio * 1.4).toFixed(1)}/5`
          : "—",
    };
  }, [profile, sessionsCompleted, programsEnrolled]);

  const journeyData = useMemo(
    () => ({
      title: "My Journey",
      xpLabel: `${completion.percent}% Complete`,
      progressRatio: completion.ratio,
      milestoneText: `Step ${completion.step} of 6: ${completion.hint}`,
    }),
    [completion],
  );

  const actionsData = useMemo(
    () => ({
      historySummary: `${sessionsCompleted} Completed`,
      programsSummary: `${programsEnrolled} Enrolled`,
      counselorsSummary: profile.county
        ? `County: ${profile.county}`
        : "View assigned care team",
      notesSummary: profile.phoneNo ? profile.phoneNo : "Update profile photo",
    }),
    [sessionsCompleted, programsEnrolled, profile.county, profile.phoneNo],
  );

  const openAvatarViewer = () => {
    setAvatarModalMode(headerProfile.avatarUrl ? "viewer" : "picker");
    setAvatarModalVisible(true);
  };

  const openAvatarPicker = () => {
    setAvatarModalMode("picker");
    setAvatarModalVisible(true);
  };

  return (
    <SafeAreaView style={screenStyles.screen} edges={[]}>
      <StatusBar
        style={scrolled ? "dark" : "dark"}
        backgroundColor={scrolled ? "#FBF9F6" : "transparent"}
        translucent
      />

      <ProfileHeaderBg />

      <ProfileTopBar
        profile={headerProfile}
        loading={headerLoading}
        scrollY={scrollY}
        scrolled={scrolled}
        onBack={() => {
          if (router.canGoBack()) {
            router.back();
          } else {
            router.replace("/(client)/home");
          }
        }}
        onSettings={() =>
          Alert.alert("Settings", "Settings options coming soon.")
        }
      />

      <Animated.ScrollView
        style={{
          flex: 1,
          zIndex: 1,
          elevation: 0,
          backgroundColor: "transparent",
        }}
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={16}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              fetchAllSections();
            }}
            tintColor={PROFILE_PALETTE.teal}
            colors={[PROFILE_PALETTE.teal]}
          />
        }
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { y: scrollY } } }],
          {
            useNativeDriver: false,
            listener: (e) => {
              const y = e.nativeEvent.contentOffset.y;
              if (y > 18 && !scrolled) setScrolled(true);
              else if (y <= 1 && scrolled) setScrolled(false);
            },
          },
        )}
      >
        <ProfileHeader
          profile={headerProfile}
          stats={stats}
          loading={headerLoading}
          error={headerError}
          onRetry={fetchHeader}
          onAvatarPress={openAvatarViewer}
          onCameraPress={openAvatarPicker}
          onPressSessions={() => router.push("/appointment")}
          onPressPrograms={() => router.push("/programs")}
          onPressScore={() =>
            Alert.alert(
              "Activity Score",
              "Consistency across sessions & profile details.",
            )
          }
        />

        <View style={screenStyles.warmSheet}>
          <View style={screenStyles.bodyInner}>
            <UserGrowth
              journey={journeyData}
              currentStep={completion.step}
              loading={growthLoading}
              error={growthError}
              onRetry={fetchHeader}
            />

            <QuickActionsGrid
              actionsData={actionsData}
              loading={actionsLoading}
              error={actionsError}
              onRetry={fetchActionsStats}
              onSessionHistory={() => router.push("/appointment")}
              onActivePrograms={() => router.push("/programs")}
              onMyCounselors={() =>
                Alert.alert(
                  "Profile Summary",
                  [
                    profile.gender && `Gender: ${profile.gender}`,
                    profile.age && `Age: ${profile.age}`,
                    profile.county && `County: ${profile.county}`,
                    profile.relationshipStatus &&
                      `Status: ${profile.relationshipStatus}`,
                  ]
                    .filter(Boolean)
                    .join("\n") || "No extra details added yet.",
                )
              }
              onResourcesNotes={openAvatarPicker}
            />

            <WellnessStreak
              streakDays={streakDays}
              totalDots={7}
              subText={`${completion.percent}% profile complete`}
              loading={streakLoading}
              error={streakError}
              onRetry={fetchStreak}
            />
          </View>
        </View>

        <View style={{ height: bottomClearance }} />
      </Animated.ScrollView>

      <AvatarManagerModal
        visible={avatarModalVisible}
        currentAvatarUrl={profile.profileImageUri}
        initialMode={avatarModalMode}
        onClose={() => setAvatarModalVisible(false)}
        onAvatarUpdated={(nextUrl) => {
          setProfile((prev) => ({ ...prev, profileImageUri: nextUrl }));
          setImageError(false);
        }}
      />
    </SafeAreaView>
  );
}
