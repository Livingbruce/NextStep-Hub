import { useEffect } from "react";
import { View } from "react-native";
import {
  Easing,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import { PROFILE_PALETTE } from "../../../styles/(client)/Profile";
import { Box } from "../appointments/AppointmentSkeleton";

export function useShimmerProgress() {
  const reduceMotion = useReducedMotion();
  const progress = useSharedValue(0);

  useEffect(() => {
    if (reduceMotion) return;
    progress.set(
      withRepeat(
        withTiming(1, { duration: 1300, easing: Easing.inOut(Easing.quad) }),
        -1,
        false,
      ),
    );
  }, [reduceMotion, progress]);

  return progress;
}

export function SkeletonBlock({
  width = "100%",
  height = 14,
  radius = 8,
  style,
  progress: externalProgress,
}) {
  const localProgress = useShimmerProgress();
  const progress = externalProgress || localProgress;
  return (
    <Box
      progress={progress}
      width={width}
      height={height}
      radius={radius}
      style={style}
    />
  );
}

export function SectionErrorCard({
  title = "Couldn't load section",
  onRetry,
  style,
}) {
  if (!onRetry) return null;
  return (
    <View
      style={[
        {
          backgroundColor: PROFILE_PALETTE.surface,
          borderRadius: 16,
          borderWidth: 1,
          borderColor: PROFILE_PALETTE.border,
          padding: 14,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 12,
        },
        style,
      ]}
    >
      <View style={{ flex: 1 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
          <View
            style={{
              width: 8,
              height: 8,
              borderRadius: 4,
              backgroundColor: PROFILE_PALETTE.amber,
            }}
          />
          <Box
            progress={useShimmerProgress()}
            width={0}
            height={0}
            style={{ display: "none" }}
          />
        </View>
      </View>
    </View>
  );
}
