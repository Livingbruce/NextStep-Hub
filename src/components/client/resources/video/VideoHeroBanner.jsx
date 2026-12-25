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
  HERO_FADE_SLICES,
  VIDEO_PALETTE,
  videoStyles as styles,
} from "../../../../styles/(client)/resources/video";

const FADE_START = 56;
const FADE_END = 136;

export function VideoStickyTopBar({
  scrollY,
  bookmarked,
  onBack,
  onToggleBookmark,
  onShare,
}) {
  const fallbackScrollY = useSharedValue(0);
  const activeScrollY = scrollY ?? fallbackScrollY;

  const barStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(
      activeScrollY.value,
      [FADE_START, FADE_END],
      ["rgba(255, 255, 255, 0)", "rgba(255, 255, 255, 0.97)"],
    ),
    borderBottomColor: interpolateColor(
      activeScrollY.value,
      [FADE_START, FADE_END],
      ["rgba(220, 230, 226, 0)", VIDEO_PALETTE.border],
    ),
  }));

  const btnBgStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(
      activeScrollY.value,
      [FADE_START, FADE_END],
      ["rgba(255, 255, 255, 0.24)", VIDEO_PALETTE.greenSoft],
    ),
  }));

  const lightIconStyle = useAnimatedStyle(() => ({
    opacity: interpolate(
      activeScrollY.value,
      [FADE_START, FADE_END],
      [1, 0],
      Extrapolation.CLAMP,
    ),
  }));

  const darkIconStyle = useAnimatedStyle(() => ({
    opacity: interpolate(
      activeScrollY.value,
      [FADE_START, FADE_END],
      [0, 1],
      Extrapolation.CLAMP,
    ),
  }));

  const renderCrossFadedIcon = (lightName, darkName, size, darkTint) => (
    <View
      style={{
        width: 40,
        height: 40,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Animated.View
        style={[
          {
            position: "absolute",
            width: 40,
            height: 40,
            alignItems: "center",
            justifyContent: "center",
          },
          lightIconStyle,
        ]}
      >
        <Ionicons name={lightName} size={size} color={VIDEO_PALETTE.white} />
      </Animated.View>
      <Animated.View
        style={[
          {
            position: "absolute",
            width: 40,
            height: 40,
            alignItems: "center",
            justifyContent: "center",
          },
          darkIconStyle,
        ]}
      >
        <Ionicons
          name={darkName}
          size={size}
          color={darkTint ?? VIDEO_PALETTE.ink}
        />
      </Animated.View>
    </View>
  );

  return (
    <Animated.View
      pointerEvents="box-none"
      style={[styles.stickyTopBarWrap, barStyle]}
    >
      <SafeAreaView edges={["top"]} style={styles.heroTopBar}>
        <TouchableOpacity onPress={onBack} activeOpacity={0.8}>
          <Animated.View style={[styles.circleBtn, btnBgStyle]}>
            {renderCrossFadedIcon("arrow-back", "arrow-back", 20)}
          </Animated.View>
        </TouchableOpacity>

        <View style={styles.heroActionsRight}>
          <TouchableOpacity onPress={onToggleBookmark} activeOpacity={0.8}>
            <Animated.View style={[styles.circleBtn, btnBgStyle]}>
              {renderCrossFadedIcon(
                bookmarked ? "bookmark" : "bookmark-outline",
                bookmarked ? "bookmark" : "bookmark-outline",
                19,
                bookmarked ? VIDEO_PALETTE.green : VIDEO_PALETTE.ink,
              )}
            </Animated.View>
          </TouchableOpacity>

          <TouchableOpacity onPress={onShare} activeOpacity={0.8}>
            <Animated.View style={[styles.circleBtn, btnBgStyle]}>
              {renderCrossFadedIcon(
                "share-social-outline",
                "share-social-outline",
                19,
              )}
            </Animated.View>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    </Animated.View>
  );
}

export default function VideoHeroBanner({
  bannerSource,
  onBannerError,
  onPlayPrimary,
}) {
  return (
    <View style={styles.stickyHeroWrap} pointerEvents="box-none">
      <View style={styles.heroBanner}>
        <Image
          source={bannerSource}
          style={styles.heroBannerImage}
          resizeMode="cover"
          onError={onBannerError}
        />
        <View style={styles.heroBannerOverlay} />

        <View style={styles.heroBottomFade} pointerEvents="none">
          {HERO_FADE_SLICES.map((sliceStyle, idx) => (
            <View key={idx} style={[styles.fadeSlice, sliceStyle]} />
          ))}
        </View>

        <TouchableOpacity
          style={styles.bannerCenterPlayWrap}
          activeOpacity={0.85}
          onPress={onPlayPrimary}
        >
          <View style={styles.bannerPlayCircle}>
            <Ionicons name="play" size={26} color={VIDEO_PALETTE.white} />
          </View>
        </TouchableOpacity>
      </View>
    </View>
  );
}
