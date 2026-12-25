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
import VideoAboutCard from "../../../../components/client/resources/video/VideoAboutCard";
import VideoActionsSection from "../../../../components/client/resources/video/VideoActionsSection";
import VideoEpisodesSection from "../../../../components/client/resources/video/VideoEpisodesSection";
import VideoHeroBanner, {
  VideoStickyTopBar,
} from "../../../../components/client/resources/video/VideoHeroBanner";
import VideoPerksCard from "../../../../components/client/resources/video/VideoPerksCard";
import VideoSeriesHeader from "../../../../components/client/resources/video/VideoSeriesHeader";
import { ASSETS } from "../../../../data/client/resources/resources";
import { videoStyles as styles } from "../../../../styles/(client)/resources/video";

function getYouTubeThumbnail(youtubeId, fallbackSource) {
  if (!youtubeId) return fallbackSource;
  return { uri: `https://img.youtube.com/vi/${youtubeId}/hqdefault.jpg` };
}

const VIDEO_SERIES_CATALOG = {
  "overcoming-anxiety": {
    id: "overcoming-anxiety",
    title: "The Disciplined Mind (Video Series)",
    subtitle: "Master Your Thoughts, Shape Your Destiny",
    author: "Victor Mburugu",
    rating: "4.8",
    reviewsCount: "(1.2k reviews)",
    views: "250K views",
    videoCountLabel: "5 Videos",
    totalDurationLabel: "~2h 15m",
    youtubeId: null,
    posterImage: ASSETS.growth,
    bannerImage: ASSETS.counseling,
    aboutParagraph1:
      "The Disciplined Mind video series brings the wisdom of self-mastery to life through practical lessons, real-life examples, and actionable tips.",
    aboutParagraph2:
      "Start watching today and take the first step towards a focused, disciplined, and successful you.",
    episodes: [
      {
        id: "ep-1",
        duration: "15:24",
        title: "1. The Power of Self-Discipline",
        description: "Discover how discipline transforms your life and goals.",
        youtubeId: null,
        thumbnail: ASSETS.growth,
        videoUrl:
          "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
      },
      {
        id: "ep-2",
        duration: "18:37",
        title: "2. Overcoming Distractions",
        description: "Learn practical ways to stay focused in a noisy world.",
        youtubeId: null,
        thumbnail: ASSETS.mentorship,
        videoUrl:
          "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4",
      },
      {
        id: "ep-3",
        duration: "20:12",
        title: "3. Building Good Habits",
        description: "Turn small actions into lasting habits.",
        youtubeId: null,
        thumbnail: ASSETS.counseling,
        videoUrl:
          "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4",
      },
    ],
  },
};

export default function VideoSeriesScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const navClearance = getNavClearance(width, insets.bottom, true);

  const series = useMemo(() => {
    const id = typeof params.id === "string" ? params.id : "overcoming-anxiety";
    if (VIDEO_SERIES_CATALOG[id]) return VIDEO_SERIES_CATALOG[id];
    return {
      ...VIDEO_SERIES_CATALOG["overcoming-anxiety"],
      id,
      title:
        typeof params.title === "string"
          ? params.title
          : VIDEO_SERIES_CATALOG["overcoming-anxiety"].title,
    };
  }, [params]);

  const [bookmarked, setBookmarked] = useState(false);
  const [statusBarStyle, setStatusBarStyle] = useState("light");
  const [activeMode, setActiveMode] = useState("watch");
  const [showAllEpisodes, setShowAllEpisodes] = useState(false);
  const [failedThumbs, setFailedThumbs] = useState({});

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

  const handleThumbError = (key) => {
    setFailedThumbs((prev) => ({ ...prev, [key]: true }));
  };

  const resolveThumb = (key, youtubeId, fallback) => {
    if (failedThumbs[key] || !youtubeId) return fallback;
    return getYouTubeThumbnail(youtubeId, fallback);
  };

  const parseDurationSec = (label) => {
    if (!label) return 855;
    const parts = String(label).split(":").map(Number);
    if (parts.length === 2 && parts.every((n) => Number.isFinite(n))) {
      return parts[0] * 60 + parts[1];
    }
    const minsMatch = String(label).match(/(\d+)\s*min/i);
    if (minsMatch) return Number(minsMatch[1]) * 60;
    return 855;
  };

  const handleWatchEpisode = (episode) => {
    const targetEpisode = episode ?? series.episodes?.[0];
    if (!targetEpisode) return;

    router.push({
      pathname: "/(client)/resources/video/player",
      params: {
        id: targetEpisode.id,
        title: targetEpisode.title,
        duration: targetEpisode.duration,
        durationSec: String(parseDurationSec(targetEpisode.duration)),
        videoUrl: targetEpisode.videoUrl,
      },
    });
  };

  const handleModeChange = (mode) => {
    setActiveMode(mode);
    if (mode === "read") {
      router.push({
        pathname: "/(client)/resources/books/[id]",
        params: { id: "overcoming-burnout", title: "Overcoming Burnout" },
      });
    } else if (mode === "listen") {
      router.push({
        pathname: "/(client)/resources/audio/[id]",
        params: { id: "disciplined-mind", title: series.title },
      });
    }
  };

  const handleBack = () =>
    router.canGoBack() ? router.back() : router.replace("/client/programs");

  return (
    <View style={styles.screen}>
      <StatusBar style={statusBarStyle} animated />

      <VideoHeroBanner
        bannerSource={resolveThumb(
          "banner",
          series.youtubeId,
          series.bannerImage,
        )}
        onBannerError={() => handleThumbError("banner")}
        onPlayPrimary={() => handleWatchEpisode(series.episodes[0])}
      />

      <VideoStickyTopBar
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
          <VideoSeriesHeader
            series={series}
            posterSource={resolveThumb(
              "poster",
              series.youtubeId,
              series.posterImage,
            )}
            onPosterError={() => handleThumbError("poster")}
            onPlayPrimary={() => handleWatchEpisode(series.episodes[0])}
          />

          <VideoActionsSection
            activeMode={activeMode}
            onWatchNow={() => handleWatchEpisode(series.episodes[0])}
            onDownloadOffline={() =>
              Alert.alert(
                "Download for Offline",
                `Saving "${series.title}" for offline playback.`,
              )
            }
            onSelectMode={handleModeChange}
          />

          <VideoEpisodesSection
            episodes={series.episodes}
            showAll={showAllEpisodes}
            resolveThumb={resolveThumb}
            onThumbError={handleThumbError}
            onToggleShowAll={() => setShowAllEpisodes((prev) => !prev)}
            onSelectEpisode={handleWatchEpisode}
          />

          <VideoPerksCard />

          <VideoAboutCard
            paragraph1={series.aboutParagraph1}
            paragraph2={series.aboutParagraph2}
          />
        </View>
      </Animated.ScrollView>
    </View>
  );
}
