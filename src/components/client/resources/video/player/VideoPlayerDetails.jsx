import { Ionicons } from "@expo/vector-icons";
import { Image, Text, TouchableOpacity, View } from "react-native";
import {
  VIDEO_PLAYER_PALETTE,
  videoPlayerStyles as styles,
} from "../../../../../styles/(client)/resources/videoPlayer";

export default function VideoPlayerDetails({
  video,
  isPlaying,
  liked,
  likeCount,
  downloaded,
  onPlayNow,
  onToggleLike,
  onDownloadOffline,
}) {
  return (
    <>
      <Text style={styles.title}>{video.title}</Text>

      <View style={styles.metaChipsRow}>
        <View style={styles.chipPill}>
          <Text style={styles.chipPillText}>{video.badgeLabel}</Text>
        </View>
        <Text style={styles.metaDotText}>• {video.durationLabel}</Text>
        <Text style={styles.metaDotText}>• {video.year}</Text>
      </View>

      <View style={styles.ratingRow}>
        <Ionicons name="star" size={14} color={VIDEO_PLAYER_PALETTE.gold} />
        <Text style={styles.ratingBold}>{video.rating}</Text>
        <Text style={styles.ratingMuted}>
          ({video.votesLabel}) • {video.viewsLabel} • {video.categoryLabel}
        </Text>
      </View>

      <View style={styles.divider} />

      <View style={styles.hostRow}>
        <Image
          source={video.hostAvatar}
          style={styles.hostAvatar}
          resizeMode="cover"
        />
        <View style={styles.hostMeta}>
          <Text style={styles.hostName} numberOfLines={1}>
            Hosted by {video.hostName}
          </Text>
          <Text style={styles.hostRole} numberOfLines={1}>
            {video.hostRole}
          </Text>
        </View>
      </View>

      <View style={styles.actionsRow}>
        <TouchableOpacity
          style={styles.playNowBtn}
          activeOpacity={0.88}
          onPress={onPlayNow}
        >
          <Ionicons
            name={isPlaying ? "pause" : "play"}
            size={18}
            color={VIDEO_PLAYER_PALETTE.white}
          />
          <Text style={styles.playNowText} numberOfLines={1}>
            {isPlaying ? "Pause" : "Play Now"}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.likeBtn, liked && styles.likeBtnActive]}
          activeOpacity={0.82}
          onPress={onToggleLike}
        >
          <Ionicons
            name={liked ? "thumbs-up" : "thumbs-up-outline"}
            size={17}
            color={
              liked ? VIDEO_PLAYER_PALETTE.green : VIDEO_PLAYER_PALETTE.ink
            }
          />
          <Text style={styles.likeCountText}>{likeCount}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.downloadBtn}
          activeOpacity={0.82}
          onPress={onDownloadOffline}
        >
          <Ionicons
            name={downloaded ? "checkmark-circle-outline" : "download-outline"}
            size={17}
            color={
              downloaded
                ? VIDEO_PLAYER_PALETTE.green
                : VIDEO_PLAYER_PALETTE.accentOrange
            }
          />
          <Text
            style={[
              styles.downloadText,
              downloaded && { color: VIDEO_PLAYER_PALETTE.green },
            ]}
            numberOfLines={1}
          >
            {downloaded ? "Downloaded" : "Download"}
          </Text>
        </TouchableOpacity>
      </View>
    </>
  );
}
