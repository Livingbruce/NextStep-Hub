import { useLocalSearchParams, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useMemo, useState } from "react";
import { Alert, useWindowDimensions, View } from "react-native";
import Animated, {
  runOnJS,
  useAnimatedScrollHandler,
  useSharedValue,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { getNavClearance } from "../../../../components/client/FloatingNav";
import AudioAboutCard from "../../../../components/client/resources/audio/AudioAboutCard";
import AudioActionsSection from "../../../../components/client/resources/audio/AudioActionsSection";
import AudioHeroBanner, {
  AudioStickyTopBar,
} from "../../../../components/client/resources/audio/AudioHeroBanner";
import AudioSeriesHeader from "../../../../components/client/resources/audio/AudioSeriesHeader";
import AudioTracksSection from "../../../../components/client/resources/audio/AudioTracksSection";
import { ASSETS } from "../../../../data/client/resources/resources";
import { audioStyles as styles } from "../../../../styles/(client)/resources/audio";

const AUDIO_SERIES_CATALOG = {
  "disciplined-mind": {
    id: "disciplined-mind",
    title: "The Disciplined Mind (Audio Series)",
    subtitle: "Master Your Thoughts, Shape Your Destiny",
    author: "Victor Mburugu",
    rating: "4.8",
    reviewsCount: "(980 reviews)",
    listens: "300K listens",
    tracksLabel: "8 Tracks",
    durationLabel: "~1h 20m",
    totalTracksCount: 8,
    priceLabel: "KES 199",
    bannerImage: ASSETS.counseling,
    posterImage: ASSETS.growth,
    aboutBody:
      "The Disciplined Mind audio series is your personal guide to self-mastery, helping you build focus, overcome distractions, and achieve your goals.",
    freeTracks: [
      {
        id: "a-1",
        title: "1. The Power of Self-Discipline",
        duration: "12 min",
        tierLabel: "Free",
        thumbnail: ASSETS.growth,
        audioUrl:
          "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3",
      },
    ],
    premiumTracks: [
      {
        id: "a-2",
        title: "2. Overcoming Distractions",
        duration: "14 min",
        tierLabel: "Premium",
        thumbnail: ASSETS.mentorship,
        audioUrl:
          "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3",
      },
      {
        id: "a-3",
        title: "3. Building Good Habits",
        duration: "15 min",
        tierLabel: "Premium",
        thumbnail: ASSETS.counseling,
        audioUrl:
          "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3",
      },
      {
        id: "a-4",
        title: "4. Mental Strength & Resilience",
        duration: "16 min",
        tierLabel: "Premium",
        thumbnail: ASSETS.attendeeOne,
        audioUrl:
          "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3",
      },
    ],
  },
};

export default function AudioSeriesScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const navClearance = getNavClearance(width, insets.bottom, true);

  const series = useMemo(() => {
    const id = typeof params.id === "string" ? params.id : "disciplined-mind";
    if (AUDIO_SERIES_CATALOG[id]) return AUDIO_SERIES_CATALOG[id];
    return {
      ...AUDIO_SERIES_CATALOG["disciplined-mind"],
      id,
      title:
        typeof params.title === "string"
          ? params.title
          : AUDIO_SERIES_CATALOG["disciplined-mind"].title,
    };
  }, [params]);

  const [bookmarked, setBookmarked] = useState(false);
  const [activeMode, setActiveMode] = useState("listen");
  const [statusBarStyle, setStatusBarStyle] = useState("light");
  const [posterFailed, setPosterFailed] = useState(false);
  const [bannerFailed, setBannerFailed] = useState(false);

  const scrollY = useSharedValue(0);
  const isDarkStatus = useSharedValue(false);

  const syncStatusBar = (dark) => {
    setStatusBarStyle(dark ? "dark" : "light");
  };

  const scrollHandler = useAnimatedScrollHandler({
    onScroll: (event) => {
      const y = event.contentOffset.y;
      scrollY.value = y;
      const shouldBeDark = y > 108;
      if (shouldBeDark !== isDarkStatus.value) {
        isDarkStatus.value = shouldBeDark;
        runOnJS(syncStatusBar)(shouldBeDark);
      }
    },
  });

  const handleBack = () =>
    router.canGoBack() ? router.back() : router.replace("/client/programs");

  const handleModeChange = (mode) => {
    setActiveMode(mode);
    if (mode === "read") {
      router.push({
        pathname: "/client/resources/books/[id]",
        params: { id: "overcoming-burnout", title: "Overcoming Burnout" },
      });
    } else if (mode === "watch") {
      router.push({
        pathname: "/client/resources/videos/[id]",
        params: { id: "overcoming-anxiety", title: "The Disciplined Mind" },
      });
    }
  };

  const parseDurationSec = (label) => {
    if (!label) return 434;
    const minsMatch = String(label).match(/(\d+)\s*min/i);
    if (minsMatch) return Number(minsMatch[1]) * 60;
    return 434;
  };

  const handlePlayTrack = (track) => {
    const targetTrack = track ?? series.freeTracks?.[0];
    if (!targetTrack) return;

    router.push({
      pathname: "(client)/resources/audio/player",
      params: {
        id: targetTrack.id,
        title: targetTrack.title,
        subtitle: `${series.author} - Audio Resource`,
        audioUrl: targetTrack.audioUrl,
        durationLabel: targetTrack.duration,
        durationSec: String(parseDurationSec(targetTrack.duration)),
      },
    });
  };

  const handleDownloadTrack = (track) => {
    Alert.alert(
      "Download Track",
      `Downloading "${track.title}" (${track.duration}).`,
    );
  };

  const handleUnlockAll = () => {
    Alert.alert(
      "Unlock Full Series",
      `Get all ${series.totalTracksCount} tracks for ${series.priceLabel}.`,
    );
  };

  return (
    <View style={styles.screen}>
      <StatusBar style={statusBarStyle} animated />

      <AudioHeroBanner
        bannerSource={bannerFailed ? ASSETS.growth : series.bannerImage}
        onBannerError={() => setBannerFailed(true)}
      />

      <AudioStickyTopBar
        scrollY={scrollY}
        bookmarked={bookmarked}
        onBack={handleBack}
        onToggleBookmark={() => setBookmarked((prev) => !prev)}
        onShare={() => Alert.alert("Share", `Sharing "${series.title}".`)}
      />

      <Animated.ScrollView
        style={styles.scrollOverlay}
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={16}
        onScroll={scrollHandler}
        contentContainerStyle={{ paddingBottom: navClearance + 28 }}
      >
        <View style={styles.heroSpacer} pointerEvents="none" />

        <View style={styles.bodySheet}>
          <AudioSeriesHeader
            series={series}
            posterSource={posterFailed ? ASSETS.counseling : series.posterImage}
            onPosterError={() => setPosterFailed(true)}
            onPlayAll={() => handlePlayTrack(series.freeTracks[0])}
          />

          <AudioActionsSection
            activeMode={activeMode}
            onPlayAll={() => handlePlayTrack(series.freeTracks[0])}
            onDownloadOffline={() =>
              Alert.alert(
                "Download for Offline",
                `Saving "${series.title}" for offline listening.`,
              )
            }
            onSelectMode={handleModeChange}
          />

          <AudioTracksSection
            freeTracks={series.freeTracks}
            premiumTracks={series.premiumTracks}
            priceLabel={series.priceLabel}
            totalTracksCount={series.totalTracksCount}
            onPlayTrack={handlePlayTrack}
            onDownloadTrack={handleDownloadTrack}
            onUnlockAll={handleUnlockAll}
          />

          <AudioAboutCard body={series.aboutBody} />
        </View>
      </Animated.ScrollView>
    </View>
  );
}
