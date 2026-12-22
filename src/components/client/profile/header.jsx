import { Ionicons } from "@expo/vector-icons";
import { Animated, Image, Text, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  PROFILE_PALETTE,
  headerStyles as styles,
} from "../../../styles/(client)/Profile";
import { SkeletonBlock, useShimmerProgress } from "./SkeletonPrimitives";

const HEADER_BG_IMAGE = require("../../../../assets/images/client/growth.png");

export function ProfileHeaderBg() {
  return (
    <View pointerEvents="none" style={styles.bgLayer}>
      <Image
        source={HEADER_BG_IMAGE}
        style={styles.bgImage}
        resizeMode="cover"
      />
      <View style={styles.bgColorOverlay} />
    </View>
  );
}

export function ProfileTopBar({
  profile,
  loading = false,
  scrollY,
  scrolled = false,
  onBack = () => {},
  onSettings = () => {},
}) {
  const insets = useSafeAreaInsets();
  const { initials = "LB", avatarUrl = null } = profile || {};

  const barOpacity = scrollY
    ? scrollY.interpolate({
        inputRange: [0, 6, 36],
        outputRange: [0, 0, 1],
        extrapolate: "clamp",
      })
    : scrolled
      ? 1
      : 0;

  const iconColor = scrolled ? PROFILE_PALETTE.ink : PROFILE_PALETTE.surface;
  const buttonStyle = scrolled ? styles.circleIconBtnScrolled : null;

  return (
    <View
      collapsable={false}
      style={[styles.topBarContainer, { paddingTop: insets.top }]}
    >
      <Animated.View
        pointerEvents="none"
        collapsable={false}
        style={[styles.topBarOwnBg, { opacity: barOpacity }]}
      />

      <View style={styles.topBarRow}>
        <View style={styles.topBarLeft}>
          <TouchableOpacity
            style={[styles.circleIconBtn, buttonStyle]}
            onPress={onBack}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel="Go back"
          >
            <Ionicons name="chevron-back" size={20} color={iconColor} />
          </TouchableOpacity>

          <Animated.View
            pointerEvents={scrolled ? "auto" : "none"}
            style={[styles.miniAvatar, { opacity: barOpacity }]}
          >
            {loading ? (
              <SkeletonBlock width={34} height={34} radius={17} />
            ) : avatarUrl ? (
              <Image
                source={{ uri: avatarUrl }}
                style={{ width: "100%", height: "100%" }}
                resizeMode="cover"
              />
            ) : (
              <Text style={styles.miniAvatarText}>{initials}</Text>
            )}
          </Animated.View>
        </View>

        <Text
          style={[styles.topBarTitle, scrolled && styles.topBarTitleScrolled]}
        >
          My Profile
        </Text>

        <View style={styles.topBarRight}>
          <TouchableOpacity
            style={[styles.circleIconBtn, buttonStyle]}
            onPress={onSettings}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel="Settings"
          >
            <Ionicons name="settings-outline" size={19} color={iconColor} />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

function ProfileHeaderSkeleton() {
  const progress = useShimmerProgress();

  return (
    <View style={styles.heroBlock} accessibilityLabel="Loading profile header">
      <View style={styles.avatarFloatWrap}>
        <View style={styles.avatarRing}>
          <SkeletonBlock
            progress={progress}
            width="100%"
            height="100%"
            radius={40}
          />
        </View>
      </View>

      <View style={styles.protrudingCard}>
        <View style={[styles.identityBlock, { gap: 7 }]}>
          <SkeletonBlock
            progress={progress}
            width={160}
            height={20}
            radius={6}
          />
          <SkeletonBlock
            progress={progress}
            width={190}
            height={13}
            radius={6}
          />
          <SkeletonBlock
            progress={progress}
            width={110}
            height={12}
            radius={6}
          />
        </View>

        <View style={styles.statsRow}>
          {[0, 1, 2].map((i) => (
            <View key={i} style={[styles.statCol, { gap: 5 }]}>
              <SkeletonBlock
                progress={progress}
                width={36}
                height={17}
                radius={6}
              />
              <SkeletonBlock
                progress={progress}
                width={58}
                height={11}
                radius={5}
              />
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}

export default function ProfileHeader({
  profile,
  stats,
  loading = false,
  error = null,
  onRetry = null,
  onAvatarPress = () => {},
  onCameraPress = () => {},
  onPressSessions = () => {},
  onPressPrograms = () => {},
  onPressScore = () => {},
}) {
  if (loading) {
    return <ProfileHeaderSkeleton />;
  }

  if (error) {
    return (
      <View style={styles.heroBlock}>
        <View
          style={[styles.protrudingCard, { marginTop: 28, paddingTop: 18 }]}
        >
          <View style={{ alignItems: "center", gap: 8, paddingVertical: 8 }}>
            <Ionicons
              name="alert-circle-outline"
              size={24}
              color={PROFILE_PALETTE.amber}
            />
            <Text style={styles.userName}>Profile header unavailable</Text>
            <Text style={styles.userEmail}>{error}</Text>
            {onRetry ? (
              <TouchableOpacity
                onPress={onRetry}
                style={{
                  marginTop: 4,
                  paddingHorizontal: 14,
                  paddingVertical: 8,
                  borderRadius: 10,
                  backgroundColor: PROFILE_PALETTE.teal,
                }}
              >
                <Text
                  style={{ color: PROFILE_PALETTE.surface, fontWeight: "700" }}
                >
                  Retry header
                </Text>
              </TouchableOpacity>
            ) : null}
          </View>
        </View>
      </View>
    );
  }

  const {
    fullName = "Client",
    initials = "C",
    email = "",
    memberSinceText = "Member",
    avatarUrl = null,
  } = profile || {};

  const {
    sessionsCompleted = 0,
    programsEnrolled = 0,
    activityScore = "—",
  } = stats || {};

  return (
    <View style={styles.heroBlock}>
      <View style={styles.avatarFloatWrap}>
        <View
          style={{
            position: "relative",
            width: 88,
            height: 88,
            zIndex: 20,
            elevation: 20,
          }}
        >
          <TouchableOpacity
            style={styles.avatarRing}
            onPress={onAvatarPress}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel="View full profile photo"
          >
            <View style={styles.avatarInner}>
              {avatarUrl ? (
                <Image
                  source={{ uri: avatarUrl }}
                  style={{ width: "100%", height: "100%" }}
                  resizeMode="cover"
                />
              ) : (
                <Text style={styles.avatarInitials}>{initials}</Text>
              )}
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={{
              position: "absolute",
              right: 2,
              bottom: 2,
              width: 30,
              height: 30,
              borderRadius: 15,
              backgroundColor: PROFILE_PALETTE.teal,
              borderWidth: 2,
              borderColor: PROFILE_PALETTE.surface,
              alignItems: "center",
              justifyContent: "center",
              zIndex: 25,
              elevation: 25,
            }}
            onPress={onCameraPress}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel="Change profile photo"
          >
            <Ionicons name="camera" size={15} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.protrudingCard}>
        <View style={styles.identityBlock}>
          <Text style={styles.userName} numberOfLines={1}>
            {fullName}
          </Text>
          {!!email && (
            <Text style={styles.userEmail} numberOfLines={1}>
              {email}
            </Text>
          )}
          <Text style={styles.memberSince} numberOfLines={1}>
            {memberSinceText}
          </Text>
        </View>

        <View style={styles.statsRow}>
          <TouchableOpacity
            style={styles.statCol}
            onPress={onPressSessions}
            activeOpacity={0.75}
          >
            <Text style={styles.statNumber}>{sessionsCompleted}</Text>
            <Text style={styles.statCaption}>Sessions</Text>
            <Text style={styles.statCaption}>completed</Text>
          </TouchableOpacity>

          <View style={styles.statDivider} />

          <TouchableOpacity
            style={styles.statCol}
            onPress={onPressPrograms}
            activeOpacity={0.75}
          >
            <Text style={styles.statNumber}>{programsEnrolled}</Text>
            <Text style={styles.statCaption}>Programs</Text>
            <Text style={styles.statCaption}>enrolled</Text>
          </TouchableOpacity>

          <View style={styles.statDivider} />

          <TouchableOpacity
            style={styles.statCol}
            onPress={onPressScore}
            activeOpacity={0.75}
          >
            <Text style={styles.statNumber}>{activityScore}</Text>
            <Text style={styles.statCaption}>Activity Score</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}
