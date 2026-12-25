import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
import { Alert, Image, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import AudioPlayerHeader from "../../../../components/client/resources/audio/player/AudioPlayerHeader";
import AudioTransportControls from "../../../../components/client/resources/audio/player/AudioTransportControls";
import AudioWaveformScrubber from "../../../../components/client/resources/audio/player/AudioWaveformScrubber";
import { useGlobalAudioPlayer } from "../../../../context/resources/AudioPlayerContext";
import { ASSETS } from "../../../../data/client/resources/resources";
import {
  PLAYER_PALETTE,
  audioPlayerStyles as styles,
} from "../../../../styles/(client)/resources/audioPlayer";

export default function AudioPlayerScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const {
    track,
    isPlaying,
    positionSec,
    durationSec,
    shuffle,
    repeat,
    setShuffle,
    setRepeat,
    playTrack,
    togglePlay,
    seekTo,
    skipBy,
  } = useGlobalAudioPlayer();

  const title =
    typeof params.title === "string"
      ? params.title
      : track?.title || "5-Minute Morning Anxiety Relief";
  const subtitle =
    typeof params.subtitle === "string"
      ? params.subtitle
      : track?.subtitle || "Counselor Sarah Wangari - Audio Resource";
  const durationLabel =
    typeof params.durationLabel === "string"
      ? params.durationLabel
      : track?.durationLabel || "15m";
  const audioUrl =
    typeof params.audioUrl === "string" ? params.audioUrl : track?.audioUrl;
  const fallbackDurationSec = Number(params.durationSec) || 434;

  const [liked, setLiked] = useState(false);
  const [downloaded, setDownloaded] = useState(false);

  useEffect(() => {
    if (!audioUrl) return;
    if (track?.audioUrl !== audioUrl) {
      playTrack(
        {
          id: typeof params.id === "string" ? params.id : "track",
          title,
          subtitle,
          audioUrl,
          durationLabel,
          durationSec: fallbackDurationSec,
          artwork: ASSETS.growth,
        },
        { autoPlay: true },
      );
    }
  }, [
    audioUrl,
    track?.audioUrl,
    params.id,
    title,
    subtitle,
    durationLabel,
    fallbackDurationSec,
    playTrack,
  ]);

  const handleBack = () => router.replace("/(client)/programs");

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
              source={track?.artwork || ASSETS.growth}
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
          onSeek={seekTo}
        />

        <AudioTransportControls
          isPlaying={isPlaying}
          shuffle={shuffle}
          repeat={repeat}
          onToggleShuffle={() => setShuffle((prev) => !prev)}
          onPrev={() => skipBy(-15)}
          onTogglePlay={togglePlay}
          onNext={() => skipBy(15)}
          onToggleRepeat={() => setRepeat((prev) => !prev)}
        />
      </View>
    </SafeAreaView>
  );
}
