import { Ionicons } from "@expo/vector-icons";
import { Text, TouchableOpacity, View } from "react-native";
import {
  PROFILE_PALETTE,
  actionsStyles as styles,
} from "../../../styles/(client)/Profile";
import { SkeletonBlock, useShimmerProgress } from "./SkeletonPrimitives";

function QuickActionsSkeleton() {
  const progress = useShimmerProgress();

  return (
    <View
      style={styles.actionsSection}
      accessibilityLabel="Loading quick actions"
    >
      <Text style={styles.sectionHeading}>Quick Actions / Feature Cards</Text>
      <View style={styles.grid2x2}>
        {[0, 1, 2, 3].map((i) => (
          <View key={i} style={[styles.featureTile, { gap: 8 }]}>
            <SkeletonBlock
              progress={progress}
              width={34}
              height={34}
              radius={10}
            />
            <SkeletonBlock
              progress={progress}
              width="72%"
              height={15}
              radius={6}
            />
            <SkeletonBlock
              progress={progress}
              width="90%"
              height={12}
              radius={5}
            />
            <SkeletonBlock
              progress={progress}
              width="40%"
              height={12}
              radius={5}
            />
          </View>
        ))}
      </View>
    </View>
  );
}

export default function QuickActionsGrid({
  actionsData,
  loading = false,
  error = null,
  onRetry = null,
  onSessionHistory = () => {},
  onActivePrograms = () => {},
  onMyCounselors = () => {},
  onResourcesNotes = () => {},
}) {
  if (loading) {
    return <QuickActionsSkeleton />;
  }

  const {
    historySummary = "0 Completed",
    programsSummary = "0 Enrolled",
    counselorsSummary = "Edit profile details",
    notesSummary = "Update avatar photo",
  } = actionsData || {};

  const tiles = [
    {
      key: "history",
      icon: "calendar-outline",
      title: "Session History",
      subtitle: error ? "Couldn't load counts" : historySummary,
      link: error && onRetry ? "Retry" : "View all",
      onPress: error && onRetry ? onRetry : onSessionHistory,
    },
    {
      key: "programs",
      icon: "book-outline",
      title: "Active Programs",
      subtitle: programsSummary,
      link: null,
      onPress: onActivePrograms,
    },
    {
      key: "counselors",
      icon: "person-outline",
      title: "Personal Info",
      subtitle: counselorsSummary,
      link: "Edit",
      onPress: onMyCounselors,
    },
    {
      key: "notes",
      icon: "camera-outline",
      title: "Profile Photo",
      subtitle: notesSummary,
      link: null,
      onPress: onResourcesNotes,
    },
  ];

  return (
    <View style={styles.actionsSection}>
      <Text style={styles.sectionHeading}>Quick Actions / Feature Cards</Text>

      <View style={styles.grid2x2}>
        {tiles.map((tile) => (
          <TouchableOpacity
            key={tile.key}
            style={styles.featureTile}
            onPress={tile.onPress}
            activeOpacity={0.82}
          >
            <View style={styles.tileIconWrap}>
              <Ionicons
                name={tile.icon}
                size={18}
                color={PROFILE_PALETTE.teal}
              />
            </View>
            <Text style={styles.tileTitle} numberOfLines={1}>
              {tile.title}
            </Text>
            <Text style={styles.tileSub} numberOfLines={2}>
              {tile.subtitle}
            </Text>
            {tile.link ? (
              <Text style={styles.tileLink}>{tile.link}</Text>
            ) : null}
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}
