import { Ionicons } from "@expo/vector-icons";
import { Image, TouchableOpacity, View } from "react-native";

import Animated, {
  Extrapolation,
  interpolate,
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
} from "react-native-reanimated";

import { SafeAreaView } from "react-native-safe-area-context";

import {
  AUDIO_FADE_SLICES,
  AUDIO_PALETTE,
  audioStyles as styles,
} from "../../../../styles/(client)/resources/audio";

const FADE_START = 56;
const FADE_END = 136;
const BTN_SIZE = 40;

export function AudioStickyTopBar({
  scrollY,
  bookmarked,
  onBack,
  onToggleBookmark,
  onShare,
}) {
  const fallbackScrollY = useSharedValue(0);
  const activeScrollY = scrollY ?? fallbackScrollY;

  // Header background transitions from transparent to white.
  const barStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(
      activeScrollY.value,
      [FADE_START, FADE_END],
      ["rgba(255, 255, 255, 0)", "rgba(255, 255, 255, 0.97)"],
      "RGB",
    ),

    borderBottomColor: interpolateColor(
      activeScrollY.value,
      [FADE_START, FADE_END],
      ["rgba(220, 230, 226, 0)", AUDIO_PALETTE.border],
      "RGB",
    ),

    borderBottomWidth: 0.5,
  }));

  // Action button backgrounds.
  const btnBgStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(
      activeScrollY.value,
      [FADE_START, FADE_END],
      ["rgba(255, 255, 255, 0.88)", AUDIO_PALETTE.greenSoft],
    ),
  }));

  // Light icon layer for the green banner.
  const lightIconStyle = useAnimatedStyle(() => ({
    opacity: interpolate(
      activeScrollY.value,
      [FADE_START, FADE_END],
      [1, 0],
      Extrapolation.CLAMP,
    ),
  }));

  // Dark icon layer for the white sticky header.
  const darkIconStyle = useAnimatedStyle(() => ({
    opacity: interpolate(
      activeScrollY.value,
      [FADE_START, FADE_END],
      [0, 1],
      Extrapolation.CLAMP,
    ),
  }));

  const renderCrossFadedIcon = (
    iconName,
    size,
    darkTint = AUDIO_PALETTE.ink,
  ) => (
    <View
      style={{
        width: BTN_SIZE,
        height: BTN_SIZE,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Animated.View
        style={[
          {
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            alignItems: "center",
            justifyContent: "center",
          },
          lightIconStyle,
        ]}
      >
        <Ionicons name={iconName} size={size} color={AUDIO_PALETTE.ink} />
      </Animated.View>

      <Animated.View
        style={[
          {
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            alignItems: "center",
            justifyContent: "center",
          },
          darkIconStyle,
        ]}
      >
        <Ionicons name={iconName} size={size} color={darkTint} />
      </Animated.View>
    </View>
  );

  return (
    <Animated.View
      pointerEvents="box-none"
      style={[styles.stickyTopBarWrap, barStyle]}
    >
      <SafeAreaView edges={["top"]} style={styles.heroTopBar}>
        <TouchableOpacity
          onPress={onBack}
          activeOpacity={0.8}
          style={{
            width: BTN_SIZE,
            height: BTN_SIZE,
          }}
        >
          <Animated.View
            style={[
              styles.circleBtn,
              btnBgStyle,
              {
                width: BTN_SIZE,
                height: BTN_SIZE,
                overflow: "hidden",
              },
            ]}
          >
            {renderCrossFadedIcon("arrow-back", 20)}
          </Animated.View>
        </TouchableOpacity>

        <View style={styles.heroActionsRight}>
          <TouchableOpacity
            onPress={onToggleBookmark}
            activeOpacity={0.8}
            style={{
              width: BTN_SIZE,
              height: BTN_SIZE,
            }}
          >
            <Animated.View
              style={[
                styles.circleBtn,
                btnBgStyle,
                {
                  width: BTN_SIZE,
                  height: BTN_SIZE,
                  overflow: "hidden",
                },
              ]}
            >
              {renderCrossFadedIcon(
                bookmarked ? "bookmark" : "bookmark-outline",
                19,
                bookmarked ? AUDIO_PALETTE.green : AUDIO_PALETTE.ink,
              )}
            </Animated.View>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={onShare}
            activeOpacity={0.8}
            style={{
              width: BTN_SIZE,
              height: BTN_SIZE,
            }}
          >
            <Animated.View
              style={[
                styles.circleBtn,
                btnBgStyle,
                {
                  width: BTN_SIZE,
                  height: BTN_SIZE,
                  overflow: "hidden",
                },
              ]}
            >
              {renderCrossFadedIcon("share-outline", 19)}
            </Animated.View>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    </Animated.View>
  );
}

export default function AudioHeroBanner({ bannerSource, onBannerError }) {
  return (
    <View style={styles.stickyHeroWrap} pointerEvents="none">
      <View style={styles.heroBanner}>
        <Image
          source={bannerSource}
          style={styles.heroBannerImage}
          resizeMode="cover"
          onError={onBannerError}
        />

        <View style={styles.heroBannerOverlay} />

        <View style={styles.heroBottomFade}>
          {AUDIO_FADE_SLICES.map((sliceStyle, idx) => (
            <View key={idx} style={[styles.fadeSlice, sliceStyle]} />
          ))}
        </View>
      </View>
    </View>
  );
}
