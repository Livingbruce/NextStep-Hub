import { Ionicons } from "@expo/vector-icons";
import { useAudioPlayer, useAudioPlayerStatus } from "expo-audio";
import { useLocalSearchParams, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect, useMemo, useState } from "react";
import { Alert, Image, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import AudioPlayerHeader from "../../../../components/client/resources/audio/player/AudioPlayerHeader";
import AudioTransportControls from "../../../../components/client/resources/audio/player/AudioTransportControls";
import AudioWaveformScrubber from "../../../../components/client/resources/audio/player/AudioWaveformScrubber";
import { ASSETS } from "../../../../data/client/resources/resources";
import {
  PLAYER_PALETTE,
  audioPlayerStyles as styles,
} from "../../../../styles/(client)/resources/audioPlayer";

export default function AudioPlayerScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();

  const title =
    typeof params.title === "string"
      ? params.title
      : "5-Minute Morning Anxiety Relief";
  const subtitle =
    typeof params.subtitle === "string"
      ? params.subtitle
      : "Counselor Sarah Wangari - Audio Resource";
  const durationLabel =
    typeof params.durationLabel === "string" ? params.durationLabel : "15m";
  const audioUrl = typeof params.audioUrl === "string" ? params.audioUrl : null;

  const fallbackDurationSec = Number(params.durationSec) || 434;

  const [liked, setLiked] = useState(false);
  const [downloaded, setDownloaded] = useState(false);
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState(false);
  const [seekPreviewSec, setSeekPreviewSec] = useState(null);

  const player = useAudioPlayer(audioUrl ? { uri: audioUrl } : null, {
    updateInterval: 250,
  });
  const status = useAudioPlayerStatus(player);

  useEffect(() => {
    player.loop = repeat;
  }, [player, repeat]);

  useEffect(() => {
    if (!audioUrl) return;
    player.replace({ uri: audioUrl });
    setSeekPreviewSec(null);
  }, [audioUrl, player]);

  const durationSec = useMemo(() => {
    if (typeof status.duration === "number" && status.duration > 0) {
      return status.duration;
    }
    return fallbackDurationSec;
  }, [status.duration, fallbackDurationSec]);

  const positionSec =
    seekPreviewSec !== null
      ? seekPreviewSec
      : typeof status.currentTime === "number"
        ? status.currentTime
        : 0;

  const isPlaying = Boolean(status.playing);

  const handleTogglePlay = () => {
    if (!audioUrl) {
      Alert.alert(
        "Audio Unavailable",
        "No audio URL was provided for this track.",
      );
      return;
    }
    if (status.playing) {
      player.pause();
    } else {
      if (status.didJustFinish || positionSec >= durationSec) {
        player.seekTo(0);
      }
      player.play();
    }
  };

  const handleSeek = (sec) => {
    const clamped = Math.max(0, Math.min(durationSec, sec));
    setSeekPreviewSec(clamped);
    player.seekTo(clamped);
    setTimeout(() => setSeekPreviewSec(null), 150);
  };

  const handleSkipBackward = () => {
    handleSeek(positionSec - 15);
  };

  const handleSkipForward = () => {
    handleSeek(positionSec + 15);
  };

  const handleBack = () => {
    try {
      player.pause();
    } catch {}
    router.replace("/(client)/programs");
  };

  return (
    <SafeAreaView style={styles.screen} edges={["top", "bottom"]}>
      <StatusBar style="dark" />

      <View style={styles.container}>
        <AudioPlayerHeader
          title="Now Playing - Audio Guide"
          onCollapse={handleBack}
          onOpenQueue={() =>
            Alert.alert("Queue", "Up next in this audio series.")
          }
          onMore={() =>
            Alert.alert("Playback Speed", "1.0x Normal • Sleep Timer Off")
          }
        />

        <View style={styles.artworkWrap}>
          <View style={styles.artworkCard}>
            <Image
              source={ASSETS.growth}
              style={styles.artworkImage}
              resizeMode="cover"
            />
          </View>
        </View>

        <View style={styles.metaBlock}>
          <Text style={styles.trackTitle} numberOfLines={2}>
            {title}
          </Text>
          <Text style={styles.trackSubtitle} numberOfLines={1}>
            {subtitle}
          </Text>

          <View style={styles.quickActionsRow}>
            <TouchableOpacity
              style={styles.quickActionBtn}
              onPress={() => setLiked((prev) => !prev)}
            >
              <Ionicons
                name={liked ? "thumbs-up" : "thumbs-up-outline"}
                size={21}
                color={liked ? PLAYER_PALETTE.teal : PLAYER_PALETTE.muted}
              />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.quickActionBtn}
              onPress={() => {
                setDownloaded((prev) => !prev);
                Alert.alert(
                  downloaded ? "Removed Offline Copy" : "Saved Offline",
                  title,
                );
              }}
            >
              <Ionicons
                name={
                  downloaded ? "checkmark-circle-outline" : "download-outline"
                }
                size={21}
                color={downloaded ? PLAYER_PALETTE.teal : PLAYER_PALETTE.muted}
              />
            </TouchableOpacity>

            <View style={styles.quickActionBtn}>
              <Ionicons
                name="time-outline"
                size={19}
                color={PLAYER_PALETTE.muted}
              />
              <Text style={styles.quickActionLabel}>{durationLabel}</Text>
            </View>

            <TouchableOpacity
              style={styles.quickActionBtn}
              onPress={() =>
                Alert.alert("Playlist", `Added "${title}" to your playlist.`)
              }
            >
              <Ionicons
                name="add-circle-outline"
                size={22}
                color={PLAYER_PALETTE.muted}
              />
            </TouchableOpacity>
          </View>
        </View>

        <AudioWaveformScrubber
          positionSec={positionSec}
          durationSec={durationSec}
          onSeek={handleSeek}
        />

        <AudioTransportControls
          isPlaying={isPlaying}
          shuffle={shuffle}
          repeat={repeat}
          onToggleShuffle={() => setShuffle((prev) => !prev)}
          onPrev={handleSkipBackward}
          onTogglePlay={handleTogglePlay}
          onNext={handleSkipForward}
          onToggleRepeat={() => setRepeat((prev) => !prev)}
        />
      </View>
    </SafeAreaView>
  );
}
