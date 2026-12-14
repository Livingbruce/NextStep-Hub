import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useLocalSearchParams, useRouter } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { useCallback, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Animated,
  Image,
  Linking,
  Share,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { supabase } from "../../../../libs/supabase";
import PosterModal from "../../../components/client/regPrograms/PosterModal";
import ProgramSections from "../../../components/client/regPrograms/ProgramSections";
import {
  fmtDayShort,
  fmtTimeOnly,
  getSlots,
} from "../../../components/counselor/programs/schedule";
import useRegProgramSlice from "../../../hooks/useRegProgramSlice";
import {
  HERO_HEIGHT,
  PALETTE,
  styles,
} from "../../../styles/(client)/programs/regPrograms";
import { useAuth } from "../../_layout";

function formatAccessMode(locationType) {
  if (!locationType) return "Session mode available";
  return locationType
    .replace(/_/g, " ")
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

export default function RegPrograms() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams();
  const { user } = useAuth();

  const programId = params.programId || params.id;
  const userId = user?.id || null;

  const {
    data: program,
    error: programError,
    loading: programLoading,
    refresh: refreshProgram,
  } = useRegProgramSlice(programId, userId, "program");

  const {
    data: participant,
    error: participantError,
    refresh: refreshParticipant,
    patchSlice: patchParticipant,
  } = useRegProgramSlice(programId, userId, "participant");

  const [submitting, setSubmitting] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [posterModalVisible, setPosterModalVisible] = useState(false);

  const scrollY = useRef(new Animated.Value(0)).current;

  const isRegistered = Boolean(participant);
  const isFree = !program?.is_paid;

  const scheduleOverview = useMemo(() => {
    if (!program) return "";
    const slots = getSlots(program);
    if (slots.length > 0) {
      const first = slots[0];
      return `${fmtDayShort(first.start)} • ${fmtTimeOnly(first.start)} – ${fmtTimeOnly(first.end)}`;
    }
    if (!program.starts_at) return "Schedule TBA";
    return new Date(program.starts_at).toLocaleString("en-US", {
      weekday: "short",
      day: "numeric",
      month: "short",
      hour: "numeric",
      minute: "2-digit",
    });
  }, [program]);

  const priceLabel = useMemo(() => {
    if (!program) return "";
    return program.is_paid
      ? `${program.currency || "KES"} ${program.amount}`
      : "Free";
  }, [program]);

  const enrollmentSummary = useMemo(() => {
    if (!program) return null;
    const baseEnrolled = Number(program.enrolled_count ?? 0);
    const capacity =
      program.max_participants != null
        ? Number(program.max_participants)
        : program.spots_left != null
          ? baseEnrolled + Number(program.spots_left)
          : null;

    if (capacity == null && baseEnrolled === 0) return null;

    const displayedEnrolled = baseEnrolled;
    const displayedSpots =
      capacity != null ? Math.max(0, capacity - displayedEnrolled) : null;

    return { displayedEnrolled, displayedSpots };
  }, [program]);

  const bottomBarHeight = 68 + Math.max(insets.bottom, 12);

  const heroDimOpacity = scrollY.interpolate({
    inputRange: [0, HERO_HEIGHT * 0.7],
    outputRange: [0.15, 0.5],
    extrapolate: "clamp",
  });

  const topBarBgColor = scrollY.interpolate({
    inputRange: [HERO_HEIGHT * 0.35, HERO_HEIGHT * 0.75],
    outputRange: ["rgba(251, 249, 246, 0)", "rgba(251, 249, 246, 0.96)"],
    extrapolate: "clamp",
  });

  const topBarBorderOpacity = scrollY.interpolate({
    inputRange: [HERO_HEIGHT * 0.45, HERO_HEIGHT * 0.75],
    outputRange: [0, 1],
    extrapolate: "clamp",
  });

  const stickyAvatarOpacity = scrollY.interpolate({
    inputRange: [HERO_HEIGHT * 0.35, HERO_HEIGHT * 0.75],
    outputRange: [0, 1],
    extrapolate: "clamp",
  });

  const stickyAvatarScale = scrollY.interpolate({
    inputRange: [HERO_HEIGHT * 0.35, HERO_HEIGHT * 0.75],
    outputRange: [0.75, 1],
    extrapolate: "clamp",
  });

  const handleToggleSave = useCallback(() => {
    setIsSaved((prev) => !prev);
  }, []);

  const handleShare = useCallback(async () => {
    if (!program) return;
    try {
      await Share.share({
        message: `${program.title} — ${scheduleOverview} (${priceLabel})`,
      });
    } catch {
      // Ignore canceled share sheets
    }
  }, [program, scheduleOverview, priceLabel]);

  const handleOpenVenueOrLink = useCallback(() => {
    const target = program?.location_details;
    if (!target || !isRegistered) return;
    if (
      program?.location_type === "virtual" ||
      /^https?:\/\//i.test(target.trim())
    ) {
      const formatted = /^https?:\/\//i.test(target.trim())
        ? target.trim()
        : `https://${target.trim()}`;
      Linking.openURL(formatted).catch(() => {
        Alert.alert("Error", "Unable to open the link on your device.");
      });
    }
  }, [program, isRegistered]);

  const handleFreeRegistration = useCallback(async () => {
    if (!program?.id || !user?.id || submitting) return;
    try {
      setSubmitting(true);
      const { data, error } = await supabase
        .from("program_participants")
        .insert([
          {
            program_id: program.id,
            client_id: user.id,
            status: "registered",
            mpesa_reference: null,
          },
        ])
        .select("id, status, mpesa_reference, client_id, program_id")
        .single();

      if (error) {
        if (error.code === "23505") {
          await patchParticipant({
            program_id: program.id,
            client_id: user.id,
            status: "registered",
            mpesa_reference: null,
          });
          Alert.alert("Notice", "You are already registered for this program.");
          return;
        }
        throw error;
      }

      await patchParticipant(data);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
        () => {},
      );
    } catch (err) {
      console.error("Registration failed:", err);
      Alert.alert("Registration Failed", err.message || "An error occurred.");
    } finally {
      setSubmitting(false);
    }
  }, [program?.id, user?.id, submitting, patchParticipant]);

  const handlePaystackProgramCheckout = useCallback(async () => {
    if (submitting || !program?.id) return;

    try {
      setSubmitting(true);

      let {
        data: { user: activeUser },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !activeUser) {
        const refreshed = await supabase.auth.refreshSession();
        activeUser = refreshed.data?.user ?? null;
        userError = refreshed.error ?? null;
      }

      if (userError || !activeUser) {
        Alert.alert(
          "Sign in required",
          userError?.message || "Your session expired. Please sign in again.",
        );
        return;
      }

      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession();

      if (sessionError || !session?.access_token) {
        Alert.alert(
          "Session missing",
          "Could not verify your login token. Please sign out and sign in again.",
        );
        return;
      }

      const { data: checkout, error: checkoutError } =
        await supabase.functions.invoke("smooth-service", {
          headers: {
            Authorization: `Bearer ${session.access_token}`,
          },
          body: {
            kind: "program",
            id: program.id,
          },
        });

      if (checkoutError || !checkout?.authorization_url) {
        let readableError =
          checkout?.error ||
          checkoutError?.message ||
          "Could not initialize Paystack payment.";

        if (checkoutError?.context) {
          try {
            const rawText = await checkoutError.context.text();
            if (rawText) {
              try {
                const parsed = JSON.parse(rawText);
                readableError = parsed?.error || parsed?.message || rawText;
              } catch {
                readableError = rawText;
              }
            }
          } catch (readErr) {
            console.error("[Program Checkout] Error reading context:", readErr);
          }
        }

        throw new Error(readableError);
      }

      const redirectUrl = "nextstephub://payment-return";
      await WebBrowser.openAuthSessionAsync(
        checkout.authorization_url,
        redirectUrl,
      );

      let confirmedParticipant = null;
      for (let attempt = 0; attempt < 8; attempt++) {
        const { data: row, error: pollErr } = await supabase
          .from("program_participants")
          .select("id, status, mpesa_reference, client_id, program_id")
          .eq("program_id", program.id)
          .eq("client_id", activeUser.id)
          .maybeSingle();

        if (pollErr) {
          console.error("[Program Poll] Error checking registration:", pollErr);
        }

        if (row && row.status === "registered") {
          confirmedParticipant = row;
          break;
        }

        if (attempt < 7) {
          await new Promise((resolve) => setTimeout(resolve, 1500));
        }
      }

      if (!confirmedParticipant) {
        Haptics.notificationAsync(
          Haptics.NotificationFeedbackType.Warning,
        ).catch(() => {});
        Alert.alert(
          "Payment not confirmed yet",
          "If you completed M-Pesa payment, pull to refresh in a moment while we confirm your registration.",
        );
        return;
      }

      await patchParticipant({
        ...confirmedParticipant,
        mpesa_reference:
          confirmedParticipant.mpesa_reference || checkout.reference || null,
      });

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
        () => {},
      );

      Alert.alert(
        "Registered",
        "Your payment was confirmed and you are now registered for this program.",
      );
    } catch (err) {
      console.error("[Program Checkout Error]:", err);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(
        () => {},
      );
      Alert.alert(
        "Couldn't start payment",
        err?.message ||
          "Something went wrong while starting Paystack checkout.",
      );
    } finally {
      setSubmitting(false);
    }
  }, [submitting, program?.id, patchParticipant]);

  const handleRegisterPress = useCallback(() => {
    if (!program || submitting || isRegistered) return;

    if (isFree) {
      Alert.alert(
        "Confirm Registration",
        `Register for "${program.title}" (Free)?`,
        [
          { text: "Cancel", style: "cancel" },
          { text: "Register", onPress: handleFreeRegistration },
        ],
      );
      return;
    }

    Alert.alert(
      "Complete Payment & Register",
      `Pay ${priceLabel} to register and reveal the mode & location for "${program.title}"?`,
      [
        { text: "Cancel", style: "cancel" },
        { text: "Pay & Register", onPress: handlePaystackProgramCheckout },
      ],
    );
  }, [
    program,
    submitting,
    isRegistered,
    isFree,
    priceLabel,
    handleFreeRegistration,
    handlePaystackProgramCheckout,
  ]);

  if (programLoading && !program) {
    return (
      <SafeAreaView style={styles.centerContainer}>
        <ActivityIndicator size="large" color={PALETTE.accent} />
        <Text style={styles.loadingText}>Loading event details...</Text>
      </SafeAreaView>
    );
  }

  if (!program && programError) {
    return (
      <SafeAreaView style={styles.centerContainer}>
        <Ionicons
          name="alert-circle-outline"
          size={48}
          color={PALETTE.danger}
        />
        <Text style={styles.errorText}>{programError}</Text>
        <TouchableOpacity style={styles.backButton} onPress={refreshProgram}>
          <Text style={styles.backButtonText}>Retry</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  if (!program) {
    return (
      <SafeAreaView style={styles.centerContainer}>
        <Ionicons
          name="alert-circle-outline"
          size={48}
          color={PALETTE.danger}
        />
        <Text style={styles.errorText}>Program not found.</Text>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Text style={styles.backButtonText}>Go Back</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  const isLinkLocation =
    program.location_type === "virtual" ||
    /^https?:\/\//i.test((program.location_details || "").trim());

  return (
    <View style={styles.screen}>
      {/* Fixed Poster Background Layer - Full Poster, No Cropping */}
      <View style={styles.fixedHeroLayer} pointerEvents="box-none">
        {program.poster_url ? (
          <TouchableOpacity
            activeOpacity={0.95}
            style={styles.fixedHeroTouchable}
            onPress={() => setPosterModalVisible(true)}
            accessibilityLabel="View poster fullscreen"
          >
            <Image
              source={{ uri: program.poster_url }}
              style={styles.fixedHeroImage}
              resizeMode="contain"
            />
            <Animated.View
              pointerEvents="none"
              style={[styles.fixedHeroDim, { opacity: heroDimOpacity }]}
            />
          </TouchableOpacity>
        ) : (
          <View style={styles.fixedHeroPlaceholder}>
            <Ionicons
              name="calendar-outline"
              size={48}
              color={PALETTE.accent}
            />
            <Text style={styles.placeholderCategory}>{program.category}</Text>
          </View>
        )}
      </View>

      {/* Top Navigation Bar with Warm Fade-In Backdrop */}
      <Animated.View
        style={[
          styles.topBar,
          {
            paddingTop: Math.max(insets.top, 14) + 6,
            backgroundColor: topBarBgColor,
            borderBottomColor: PALETTE.border,
            borderBottomWidth: topBarBorderOpacity.interpolate({
              inputRange: [0, 1],
              outputRange: [0, 1],
            }),
          },
        ]}
        pointerEvents="box-none"
      >
        <View style={styles.topLeftGroup}>
          <TouchableOpacity
            style={styles.circleIconBtn}
            onPress={() => router.back()}
            activeOpacity={0.8}
            accessibilityLabel="Go back"
          >
            <Ionicons
              name="chevron-back"
              size={20}
              color={PALETTE.textPrimary}
            />
          </TouchableOpacity>

          {Boolean(program.poster_url) && (
            <Animated.View
              style={[
                styles.stickyMiniPosterWrap,
                {
                  opacity: stickyAvatarOpacity,
                  transform: [{ scale: stickyAvatarScale }],
                },
              ]}
            >
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => setPosterModalVisible(true)}
                accessibilityLabel="Open poster fullscreen"
              >
                <Image
                  source={{ uri: program.poster_url }}
                  style={styles.stickyMiniPosterImage}
                  resizeMode="cover"
                />
              </TouchableOpacity>
            </Animated.View>
          )}
        </View>

        <View style={styles.topActionsRight}>
          <TouchableOpacity
            style={styles.circleIconBtn}
            onPress={handleToggleSave}
            activeOpacity={0.8}
            accessibilityLabel="Save program"
          >
            <Ionicons
              name={isSaved ? "heart" : "heart-outline"}
              size={19}
              color={isSaved ? PALETTE.danger : PALETTE.textPrimary}
            />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.circleIconBtn}
            onPress={handleShare}
            activeOpacity={0.8}
            accessibilityLabel="Share program"
          >
            <Ionicons
              name="share-social-outline"
              size={19}
              color={PALETTE.textPrimary}
            />
          </TouchableOpacity>
        </View>
      </Animated.View>

      {/* Scrolling Content Sheet Rising Over Fixed Poster */}
      <Animated.ScrollView
        style={styles.scrollView}
        contentContainerStyle={{ paddingBottom: bottomBarHeight + 24 }}
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={16}
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { y: scrollY } } }],
          { useNativeDriver: false },
        )}
      >
        <TouchableOpacity
          activeOpacity={1}
          style={styles.heroSpacer}
          onPress={() => program.poster_url && setPosterModalVisible(true)}
          accessibilityLabel="View poster fullscreen"
        />

        <View style={styles.sheetContainer}>
          <View style={styles.categoryPill}>
            <Text style={styles.categoryPillText}>{program.category}</Text>
          </View>

          <Text style={styles.programTitle}>{program.title}</Text>

          {/* Independent Participant Slice Error Flag */}
          {participantError && !isRegistered && (
            <View style={styles.sliceErrorBox}>
              <View style={styles.sliceErrorLeft}>
                <Ionicons
                  name="warning-outline"
                  size={18}
                  color={PALETTE.danger}
                />
                <Text style={styles.sliceErrorText}>
                  Registration status check failed: {participantError}
                </Text>
              </View>
              <TouchableOpacity
                onPress={refreshParticipant}
                activeOpacity={0.8}
              >
                <Text style={styles.readMoreLink}>Retry</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* Schedule, Mode & Location/Link with Opaque Masks */}
          <View style={styles.metaList}>
            <View style={styles.metaRow}>
              <Ionicons
                name="calendar-outline"
                size={17}
                color={PALETTE.accent}
              />
              <Text style={styles.metaText}>{scheduleOverview}</Text>
            </View>

            <View style={styles.metaRow}>
              <Ionicons
                name="layers-outline"
                size={17}
                color={PALETTE.accent}
              />
              <View style={styles.metaValueWrap}>
                <Text
                  style={[styles.metaText, { opacity: isRegistered ? 1 : 0 }]}
                  numberOfLines={1}
                >
                  {formatAccessMode(program.location_type)}
                </Text>
                {!isRegistered && (
                  <View style={styles.opaqueMaskCover}>
                    <Text style={styles.opaqueMaskLabel}>
                      Mode hidden until registered
                    </Text>
                  </View>
                )}
              </View>
            </View>

            <View style={styles.metaRow}>
              <Ionicons
                name="location-outline"
                size={17}
                color={PALETTE.accent}
              />
              <View style={styles.metaValueWrap}>
                <Text
                  onPress={isLinkLocation ? handleOpenVenueOrLink : undefined}
                  style={[
                    styles.metaText,
                    isLinkLocation && styles.metaLinkText,
                    { opacity: isRegistered ? 1 : 0 },
                  ]}
                  numberOfLines={1}
                >
                  {program.location_details ||
                    "Details provided upon registration"}
                </Text>
                {!isRegistered && (
                  <View style={styles.opaqueMaskCover}>
                    <Text style={styles.opaqueMaskLabel}>
                      Location & link hidden until registered
                    </Text>
                  </View>
                )}
              </View>
            </View>
          </View>

          {/* Enrollment & Spots Count */}
          {enrollmentSummary && (
            <View style={styles.enrollmentRow}>
              <Text style={styles.enrollmentSummary}>
                <Text style={styles.enrollmentHighlight}>
                  {enrollmentSummary.displayedEnrolled} Enrolled
                </Text>
                {enrollmentSummary.displayedSpots != null
                  ? ` • ${enrollmentSummary.displayedSpots} Spots Left`
                  : ""}
              </Text>
            </View>
          )}

          <ProgramSections programId={programId} userId={userId} />
        </View>
      </Animated.ScrollView>

      {/* Bottom Registration / Payment Bar */}
      <View
        style={[
          styles.bottomBar,
          { paddingBottom: Math.max(insets.bottom, 12) },
        ]}
      >
        <View style={styles.priceCol}>
          <Text style={styles.priceCaption}>
            {isFree ? "Access" : "Payment"}
          </Text>
          <View style={styles.priceRow}>
            <Text style={styles.priceValue}>{priceLabel}</Text>
          </View>
        </View>

        <TouchableOpacity
          style={[styles.ctaButton, isRegistered && styles.ctaButtonRegistered]}
          onPress={handleRegisterPress}
          disabled={submitting || isRegistered}
          activeOpacity={0.85}
        >
          {submitting ? (
            <ActivityIndicator
              color={isRegistered ? PALETTE.accent : PALETTE.white}
            />
          ) : (
            <Text
              style={[
                styles.ctaButtonText,
                isRegistered && styles.ctaButtonTextRegistered,
              ]}
            >
              {isRegistered
                ? "Registered"
                : isFree
                  ? "Register Free"
                  : "Pay & Register"}
            </Text>
          )}
        </TouchableOpacity>
      </View>

      <PosterModal
        visible={posterModalVisible}
        onClose={() => setPosterModalVisible(false)}
        programId={programId}
        userId={userId}
      />
    </View>
  );
}
