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
    if (reduceMotion) {
      progress.set(0);
      return;
    }

    progress.set(
      withRepeat(
        withTiming(1, {
          duration: 1300,
          easing: Easing.inOut(Easing.quad),
        }),
        -1,
        false,
      ),
    );

    return () => {
      progress.set(0);
    };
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
  const progress = externalProgress ?? localProgress;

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

          <View style={{ flex: 1 }}>
            <View
              style={{
                height: 14,
                justifyContent: "center",
              }}
            >
              <View
                style={{
                  height: 14,
                  width: "75%",
                  borderRadius: 4,
                  backgroundColor: PROFILE_PALETTE.border,
                }}
              />
            </View>
          </View>
        </View>

        <View style={{ marginTop: 6 }}>
          <View
            style={{
              height: 12,
              width: "90%",
              borderRadius: 4,
              backgroundColor: PROFILE_PALETTE.border,
            }}
          />
        </View>
      </View>

      <View
        style={{
          width: 64,
          height: 34,
          borderRadius: 10,
          backgroundColor: PROFILE_PALETTE.teal,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <View
          style={{
            width: 30,
            height: 5,
            borderRadius: 4,
            backgroundColor: PROFILE_PALETTE.surface,
          }}
        />
      </View>
    </View>
  );
}
