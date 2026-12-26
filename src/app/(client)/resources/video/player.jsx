import { useLocalSearchParams, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useMemo, useState } from "react";
import { Alert, ScrollView, View } from "react-native";

import VideoPlayerDetails from "../../../../components/client/resources/video/player/VideoPlayerDetails";
import VideoPlayerStage from "../../../../components/client/resources/video/player/VideoPlayerStage";
import VideoRelatedSection from "../../../../components/client/resources/video/player/VideoRelatedSection";

import { ASSETS } from "../../../../data/client/resources/resources";
import { videoPlayerStyles as styles } from "../../../../styles/(client)/resources/videoPlayer";

const DEFAULT_VIDEO = {
  id: "boundaries-masterclass",
  title: "Setting Boundaries at Work & Home",
  badgeLabel: "Featured Short Masterclass",
  durationLabel: "14 min",
  durationSec: 855,
  year: "2026",
  rating: "4.8",
  votesLabel: "214 votes",
  viewsLabel: "1.8K Views",
  categoryLabel: "Wellness Short",
  hostName: "Counselor David Mwangi",
  hostRole: "Workplace Stress Specialist",
  hostAvatar: ASSETS.attendeeOne,
  posterImage: ASSETS.counseling,
  videoUrl:
    "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
  baseLikes: 148,
  related: [
    {
      id: "imposter-syndrome",
      title: "Signs of Imposter Syndrome",
      duration: "09:10",
      thumbnail: ASSETS.growth,
      videoUrl:
        "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4",
    },
    {
      id: "micro-stresses",
      title: "Healing from Micro-stresses",
      duration: "11:50",
      thumbnail: ASSETS.mentorship,
      videoUrl:
        "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4",
    },
    {
      id: "difficult-conversations",
      title: "Managing Difficult Conversations",
      duration: "13:20",
      thumbnail: ASSETS.counseling,
      videoUrl:
        "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoy.mp4",
    },
  ],
};

export default function VideoPlayerScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();

  const video = useMemo(
    () => ({
      ...DEFAULT_VIDEO,
      id: typeof params.id === "string" ? params.id : DEFAULT_VIDEO.id,
      title:
        typeof params.title === "string" ? params.title : DEFAULT_VIDEO.title,
      durationLabel:
        typeof params.duration === "string"
          ? params.duration
          : DEFAULT_VIDEO.durationLabel,
      durationSec: Number(params.durationSec) || DEFAULT_VIDEO.durationSec,
      videoUrl:
        typeof params.videoUrl === "string" && params.videoUrl.length > 0
          ? params.videoUrl
          : DEFAULT_VIDEO.videoUrl,
    }),
    [params],
  );

  const [muted, setMuted] = useState(false);
  const [liked, setLiked] = useState(false);
  const [downloaded, setDownloaded] = useState(false);

  const handleBack = () => {
    router.replace("/(client)/programs");
  };

  const handleSelectRelated = (item) => {
    router.replace({
      pathname: "/(client)/resources/video/player",
      params: {
        id: item.id,
        title: item.title,
        duration: item.duration,
        videoUrl: item.videoUrl,
      },
    });
  };

  // Changing the key remounts the player and resets its playback state.
  // This replaces the previous state-resetting useEffect.
  const playerKey = `${video.id}-${video.videoUrl}-${video.durationSec}`;

  return (
    <VideoPlayerContent
      key={playerKey}
      video={video}
      muted={muted}
      setMuted={setMuted}
      liked={liked}
      setLiked={setLiked}
      downloaded={downloaded}
      setDownloaded={setDownloaded}
      onBack={handleBack}
      onSelectRelated={handleSelectRelated}
    />
  );
}

function VideoPlayerContent({
  video,
  muted,
  setMuted,
  liked,
  setLiked,
  downloaded,
  setDownloaded,
  onBack,
  onSelectRelated,
}) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [positionSec, setPositionSec] = useState(0);
  const [durationSec, setDurationSec] = useState(video.durationSec);

  return (
    <View style={styles.screen}>
      <StatusBar style="light" />

      <VideoPlayerStage
        headerTitle="Video Resource"
        videoUrl={video.videoUrl}
        posterSource={video.posterImage}
        isPlaying={isPlaying}
        muted={muted}
        positionSec={positionSec}
        durationSec={durationSec}
        onBack={onBack}
        onShare={() => Alert.alert("Share", `Sharing "${video.title}".`)}
        onTogglePlay={() => setIsPlaying((previous) => !previous)}
        onPlayingChange={setIsPlaying}
        onToggleMute={() => setMuted((previous) => !previous)}
        onSeek={setPositionSec}
        onProgress={setPositionSec}
        onDurationLoaded={setDurationSec}
        onToggleFullscreen={() =>
          Alert.alert(
            "Player",
            "Fullscreen controls are unavailable on this device.",
          )
        }
      />

      <ScrollView
        style={styles.scrollBody}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <VideoPlayerDetails
          video={video}
          isPlaying={isPlaying}
          liked={liked}
          likeCount={video.baseLikes + (liked ? 1 : 0)}
          downloaded={downloaded}
          onPlayNow={() => setIsPlaying((previous) => !previous)}
          onToggleLike={() => setLiked((previous) => !previous)}
          onDownloadOffline={() => {
            setDownloaded((previous) => !previous);

            Alert.alert(
              downloaded ? "Removed Offline Copy" : "Saved Offline",
              video.title,
            );
          }}
        />

        <VideoRelatedSection
          items={video.related}
          onSelectVideo={onSelectRelated}
        />
      </ScrollView>
    </View>
  );
}
