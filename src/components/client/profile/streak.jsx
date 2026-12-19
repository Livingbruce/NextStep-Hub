import { Ionicons } from "@expo/vector-icons";
import { Text, TouchableOpacity, View } from "react-native";
import {
  PROFILE_PALETTE,
  streakStyles as styles,
} from "../../../styles/(client)/Profile";
import { SkeletonBlock, useShimmerProgress } from "./SkeletonPrimitives";

const FLAME_ACTIVE_COLOR = PROFILE_PALETTE.amber;
const FLAME_INACTIVE_COLOR = PROFILE_PALETTE.dotInactive;

function WellnessStreakSkeleton({ totalDots = 7 }) {
  const progress = useShimmerProgress();

  return (
    <View
      style={styles.streakCard}
      accessibilityLabel="Loading wellness streak"
    >
      <View style={[styles.streakLeft, { gap: 6 }]}>
        <SkeletonBlock progress={progress} width={115} height={15} radius={6} />
        <SkeletonBlock progress={progress} width={150} height={12} radius={5} />
      </View>
      <View style={styles.dotsRow}>
        {Array.from({ length: totalDots }).map((_, idx) => (
          <SkeletonBlock
            key={idx}
            progress={progress}
            width={18}
            height={18}
            radius={9}
          />
        ))}
      </View>
    </View>
  );
}

export default function WellnessStreak({
  streakDays = 0,
  totalDots = 7,
  subText = "Keep going",
  loading = false,
  error = null,
  onRetry = null,
}) {
  if (loading) {
    return <WellnessStreakSkeleton totalDots={totalDots} />;
  }

  const filledCount = Math.max(0, Math.min(totalDots, streakDays));

  return (
    <View style={styles.streakCard}>
      <View style={styles.streakLeft}>
        <Text style={styles.streakTitle}>Wellness Streak</Text>
        <Text style={styles.streakSub} numberOfLines={1}>
          {error || subText}
        </Text>
      </View>

      {error && onRetry ? (
        <TouchableOpacity onPress={onRetry}>
          <Text style={{ color: PROFILE_PALETTE.teal, fontWeight: "700" }}>
            Retry
          </Text>
        </TouchableOpacity>
      ) : (
        <View style={styles.dotsRow}>
          {Array.from({ length: totalDots }).map((_, idx) => {
            const isFilled = idx < filledCount;
            return (
              <Ionicons
                key={idx}
                name={isFilled ? "flame" : "flame-outline"}
                size={18}
                color={isFilled ? FLAME_ACTIVE_COLOR : FLAME_INACTIVE_COLOR}
              />
            );
          })}
        </View>
      )}
    </View>
  );
}
