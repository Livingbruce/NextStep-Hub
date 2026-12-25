import { Ionicons } from "@expo/vector-icons";
import { Image, Text, TouchableOpacity, View } from "react-native";
import {
  VIDEO_PALETTE,
  videoStyles as styles,
} from "../../../../styles/(client)/resources/video";

export default function VideoEpisodesSection({
  episodes,
  showAll,
  resolveThumb,
  onThumbError,
  onToggleShowAll,
  onSelectEpisode,
}) {
  const visibleEpisodes = showAll ? episodes : episodes.slice(0, 3);

  return (
    <>
      <View style={styles.sectionHeaderRow}>
        <View style={styles.sectionHeaderLeft}>
          <Ionicons
            name="play-circle-outline"
            size={20}
            color={VIDEO_PALETTE.green}
          />
          <Text style={styles.sectionTitle}>Video Series</Text>
        </View>

        <TouchableOpacity style={styles.seeAllBtn} onPress={onToggleShowAll}>
          <Text style={styles.seeAllText}>
            {showAll ? "Show Less" : "See All"}
          </Text>
          <Ionicons
            name="arrow-forward"
            size={15}
            color={VIDEO_PALETTE.green}
          />
        </TouchableOpacity>
      </View>

      {visibleEpisodes.map((episode) => (
        <TouchableOpacity
          key={episode.id}
          style={styles.episodeCard}
          activeOpacity={0.9}
          onPress={() => onSelectEpisode(episode)}
        >
          <View style={styles.episodeThumbWrap}>
            <Image
              source={resolveThumb(
                episode.id,
                episode.youtubeId,
                episode.thumbnail,
              )}
              style={styles.episodeThumb}
              resizeMode="cover"
              onError={() => onThumbError(episode.id)}
            />
            <View style={styles.durationBadge}>
              <Text style={styles.durationText}>{episode.duration}</Text>
            </View>
          </View>

          <View style={styles.episodeBody}>
            <Text style={styles.episodeTitle} numberOfLines={1}>
              {episode.title}
            </Text>
            <Text style={styles.episodeDesc} numberOfLines={2}>
              {episode.description}
            </Text>
          </View>

          <View style={styles.episodePlayBtn}>
            <Ionicons name="play" size={15} color={VIDEO_PALETTE.green} />
          </View>
        </TouchableOpacity>
      ))}
    </>
  );
}
