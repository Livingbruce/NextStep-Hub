import { Ionicons } from "@expo/vector-icons";
import { useEventListener } from "expo";
import { useVideoPlayer, VideoView } from "expo-video";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  Image,
  Text,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  videoPlayerStyles as styles,
  VIDEO_PLAYER_PALETTE,
} from "../../../../../styles/(client)/resources/videoPlayer";

function formatClock(sec) {
  const safe = Math.max(0, Math.floor(sec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;

  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

// Expo Video exposes muted as a writable player property.
// Keep this external API mutation outside the component's hook scope.
function syncPlayerMuted(player, muted) {
  player.muted = Boolean(muted);
}

function VideoPlayerStageContent({
  headerTitle,
  videoUrl,
  posterSource,
  isPlaying,
  muted,
  positionSec,
  durationSec,
  onBack,
  onShare,
  onTogglePlay,
  onPlayingChange,
  onToggleMute,
  onSeek,
  onProgress,
  onDurationLoaded,
  onToggleFullscreen,
}) {
  const [barWidth, setBarWidth] = useState(1);
  const [hasStarted, setHasStarted] = useState(false);

  const videoViewRef = useRef(null);
  const lastReportedSecRef = useRef(-1);

  const player = useVideoPlayer(null, (p) => {
    p.loop = false;
    p.timeUpdateEventInterval = 0.5;
  });

  // Load or replace the video source.
  useEffect(() => {
    lastReportedSecRef.current = -1;

    if (!videoUrl) return undefined;

    let active = true;

    player.replaceAsync({ uri: videoUrl }).catch((error) => {
      if (active) {
        console.error("Video source loading error:", error);
      }
    });

    return () => {
      active = false;
    };
  }, [videoUrl, player]);

  // Synchronize mute state with the native video player.
  useEffect(() => {
    syncPlayerMuted(player, muted);
  }, [player, muted]);

  // Synchronize playback with the parent component.
  useEffect(() => {
    if (!videoUrl) {
      player.pause();
      return;
    }

    if (isPlaying) {
      player.play();
    } else {
      player.pause();
    }
  }, [isPlaying, videoUrl, player]);

  // Listen for native playback changes.
  useEventListener(player, "playingChange", (event) => {
    if (event.isPlaying) {
      setHasStarted(true);
    }

    onPlayingChange?.(event.isPlaying);
  });

  // Listen for video duration.
  useEventListener(player, "sourceLoad", (event) => {
    if (typeof event.duration === "number" && event.duration > 0) {
      onDurationLoaded?.(event.duration);
    }
  });

  // Listen for playback progress.
  useEventListener(player, "timeUpdate", (event) => {
    const sec = Math.floor(event.currentTime || 0);

    if (sec !== lastReportedSecRef.current) {
      lastReportedSecRef.current = sec;
      onProgress?.(event.currentTime);
    }
  });

  // Handle playback completion.
  useEventListener(player, "playToEnd", () => {
    onPlayingChange?.(false);
  });

  const progress =
    durationSec > 0 ? Math.max(0, Math.min(1, positionSec / durationSec)) : 0;

  // Seek using Expo Video's public API.
  const handleScrub = useCallback(
    (event) => {
      if (!onSeek || barWidth <= 0 || durationSec <= 0) return;

      const ratio = Math.max(
        0,
        Math.min(1, event.nativeEvent.locationX / barWidth),
      );

      const targetSec = Math.round(ratio * durationSec);

      player.seekTo(targetSec);

      setHasStarted(true);
      onSeek(targetSec);
    },
    [onSeek, barWidth, durationSec, player],
  );

  const handleFullscreen = useCallback(() => {
    if (videoViewRef.current?.enterFullscreen) {
      videoViewRef.current.enterFullscreen().catch(() => {
        onToggleFullscreen?.();
      });

      return;
    }

    onToggleFullscreen?.();
  }, [onToggleFullscreen]);

  return (
    <View style={styles.pinnedStageWrap}>
      <SafeAreaView edges={["top"]} style={styles.topBar}>
        <TouchableOpacity
          style={styles.headerBtn}
          onPress={onBack}
          activeOpacity={0.75}
        >
          <Ionicons
            name="arrow-back"
            size={22}
            color={VIDEO_PLAYER_PALETTE.white}
          />
        </TouchableOpacity>

        <Text style={styles.headerTitle} numberOfLines={1}>
          {headerTitle}
        </Text>

        <TouchableOpacity
          style={styles.headerBtn}
          onPress={onShare}
          activeOpacity={0.75}
        >
          <Ionicons
            name="share-outline"
            size={22}
            color={VIDEO_PLAYER_PALETTE.white}
          />
        </TouchableOpacity>
      </SafeAreaView>

      <View style={styles.videoBox}>
        {videoUrl ? (
          <VideoView
            ref={videoViewRef}
            player={player}
            style={styles.videoPoster}
            contentFit="cover"
            nativeControls={false}
            allowsFullscreen
            allowsPictureInPicture
          />
        ) : null}

        {(!videoUrl || (!hasStarted && !isPlaying)) && (
          <Image
            source={posterSource}
            style={[
              styles.videoPoster,
              videoUrl
                ? {
                    position: "absolute",
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                  }
                : null,
            ]}
            resizeMode="cover"
          />
        )}

        <TouchableOpacity
          style={styles.centerPlayOverlay}
          activeOpacity={0.85}
          onPress={onTogglePlay}
        >
          <View style={styles.centerPlayIconWrap}>
            <Ionicons
              name={isPlaying ? "pause" : "play"}
              size={44}
              color="rgba(255, 255, 255, 0.92)"
              style={!isPlaying ? { marginLeft: 4 } : undefined}
            />
          </View>
        </TouchableOpacity>

        <View style={styles.controlsOverlay}>
          <TouchableWithoutFeedback onPress={handleScrub}>
            <View
              style={styles.scrubTrackWrap}
              onLayout={(event) =>
                setBarWidth(event.nativeEvent.layout.width || 1)
              }
            >
              <View style={styles.scrubRail}>
                <View
                  style={[styles.scrubFill, { width: `${progress * 100}%` }]}
                />

                <View
                  style={[styles.scrubThumb, { left: progress * barWidth }]}
                />
              </View>
            </View>
          </TouchableWithoutFeedback>

          <View style={styles.controlsRow}>
            <View style={styles.controlsLeft}>
              <TouchableOpacity onPress={onTogglePlay} activeOpacity={0.75}>
                <Ionicons
                  name={isPlaying ? "pause" : "play"}
                  size={19}
                  color={VIDEO_PLAYER_PALETTE.white}
                />
              </TouchableOpacity>

              <TouchableOpacity onPress={onToggleMute} activeOpacity={0.75}>
                <Ionicons
                  name={muted ? "volume-mute" : "volume-high"}
                  size={19}
                  color={VIDEO_PLAYER_PALETTE.white}
                />
              </TouchableOpacity>

              <Text style={styles.timeLabel}>
                {formatClock(positionSec)} / {formatClock(durationSec)}
              </Text>
            </View>

            <View style={styles.controlsRight}>
              <View style={styles.hdBadge}>
                <Text style={styles.hdText}>HD</Text>
              </View>

              <TouchableOpacity onPress={handleFullscreen} activeOpacity={0.75}>
                <Ionicons
                  name="tv-outline"
                  size={18}
                  color={VIDEO_PLAYER_PALETTE.white}
                />
              </TouchableOpacity>

              <TouchableOpacity onPress={handleFullscreen} activeOpacity={0.75}>
                <Ionicons
                  name="expand-outline"
                  size={19}
                  color={VIDEO_PLAYER_PALETTE.white}
                />
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </View>
    </View>
  );
}

export default function VideoPlayerStage(props) {
  // A new video gets fresh playback state and a fresh player instance.
  const videoKey = props.videoUrl || "no-video";

  return <VideoPlayerStageContent key={videoKey} {...props} />;
}
