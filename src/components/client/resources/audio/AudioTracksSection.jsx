import { Ionicons } from "@expo/vector-icons";
import { Image, Text, TouchableOpacity, View } from "react-native";
import {
  AUDIO_PALETTE,
  audioStyles as styles,
} from "../../../../styles/(client)/resources/audio";

function TrackRow({ track, isFirst, onPlay, onDownload }) {
  return (
    <TouchableOpacity
      style={[styles.trackRow, isFirst && styles.trackRowFirst]}
      activeOpacity={0.85}
      onPress={() => onPlay(track)}
    >
      <View style={styles.trackThumbWrap}>
        <Image
          source={track.thumbnail}
          style={styles.trackThumb}
          resizeMode="cover"
        />
        <View style={styles.trackPlayOverlay}>
          <View style={styles.trackPlayCircle}>
            <Ionicons name="play" size={13} color={AUDIO_PALETTE.white} />
          </View>
        </View>
      </View>

      <View style={styles.trackMeta}>
        <Text style={styles.trackTitle} numberOfLines={1}>
          {track.title}
        </Text>
        <Text style={styles.trackSub} numberOfLines={1}>
          {track.duration} • {track.tierLabel}
        </Text>
      </View>

      <TouchableOpacity
        style={styles.trackDownloadBtn}
        activeOpacity={0.75}
        onPress={() => onDownload(track)}
      >
        <Ionicons
          name="download-outline"
          size={19}
          color={AUDIO_PALETTE.green}
        />
      </TouchableOpacity>
    </TouchableOpacity>
  );
}

export default function AudioTracksSection({
  freeTracks,
  premiumTracks,
  priceLabel,
  totalTracksCount,
  onPlayTrack,
  onDownloadTrack,
  onUnlockAll,
}) {
  return (
    <>
      {/* Free Audio */}
      <View style={styles.sectionCard}>
        <View style={styles.sectionTopRow}>
          <View style={styles.sectionTitleRow}>
            <Ionicons name="gift" size={17} color="#E65100" />
            <Text style={styles.sectionTitle}>Free Audio</Text>
          </View>
          <View style={styles.freeBadge}>
            <Text style={styles.freeBadgeText}>Free</Text>
          </View>
        </View>

        <Text style={styles.sectionSubtitle}>
          Start with these free tracks to experience the power of a disciplined
          mind.
        </Text>

        {freeTracks.map((track, idx) => (
          <TrackRow
            key={track.id}
            track={track}
            isFirst={idx === 0}
            onPlay={onPlayTrack}
            onDownload={onDownloadTrack}
          />
        ))}
      </View>

      {/* Premium Audio */}
      <View style={styles.sectionCard}>
        <View style={styles.sectionTopRow}>
          <View style={styles.sectionTitleRow}>
            <Ionicons name="trophy" size={17} color={AUDIO_PALETTE.gold} />
            <Text style={styles.sectionTitle}>Premium Audio</Text>
          </View>
          <View style={styles.priceBadge}>
            <Text style={styles.priceBadgeText}>{priceLabel}</Text>
          </View>
        </View>

        <Text style={styles.sectionSubtitle}>
          Unlock the full series for deeper learning and lasting change.
        </Text>

        {premiumTracks.map((track, idx) => (
          <TrackRow
            key={track.id}
            track={track}
            isFirst={idx === 0}
            onPlay={onPlayTrack}
            onDownload={onDownloadTrack}
          />
        ))}

        <TouchableOpacity
          style={styles.unlockBanner}
          activeOpacity={0.88}
          onPress={onUnlockAll}
        >
          <View style={styles.unlockBannerLeft}>
            <Ionicons
              name="lock-closed"
              size={15}
              color={AUDIO_PALETTE.green}
            />
            <Text style={styles.unlockBannerText}>
              Get all {totalTracksCount} tracks for just {priceLabel}
            </Text>
          </View>
          <Ionicons
            name="chevron-forward"
            size={18}
            color={AUDIO_PALETTE.muted}
          />
        </TouchableOpacity>
      </View>
    </>
  );
}
