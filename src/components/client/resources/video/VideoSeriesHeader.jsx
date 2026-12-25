import { Ionicons } from "@expo/vector-icons";
import { Image, Text, TouchableOpacity, View } from "react-native";
import {
  VIDEO_PALETTE,
  videoStyles as styles,
} from "../../../../styles/(client)/resources/video";

export default function VideoSeriesHeader({
  series,
  posterSource,
  onPosterError,
  onPlayPrimary,
}) {
  return (
    <View style={styles.headerRow}>
      <TouchableOpacity
        style={styles.posterCard}
        activeOpacity={0.9}
        onPress={onPlayPrimary}
      >
        <Image
          source={posterSource}
          style={styles.posterImage}
          resizeMode="cover"
          onError={onPosterError}
        />
        <View style={styles.posterOverlayBadge}>
          <View style={styles.posterPlayCircle}>
            <Ionicons name="play" size={20} color={VIDEO_PALETTE.white} />
          </View>
        </View>
        <Text style={styles.posterFooterText}>WATCH • LEARN • GROW</Text>
      </TouchableOpacity>

      <View style={styles.metaCol}>
        <View style={styles.typePill}>
          <Ionicons name="play" size={11} color={VIDEO_PALETTE.green} />
          <Text style={styles.typePillText}>Video</Text>
        </View>

        <Text style={styles.seriesTitle} numberOfLines={3}>
          {series.title}
        </Text>
        <Text style={styles.seriesSubtitle} numberOfLines={2}>
          {series.subtitle}
        </Text>

        <View style={styles.authorRow}>
          <Ionicons name="person" size={12} color={VIDEO_PALETTE.ink} />
          <Text style={styles.authorName} numberOfLines={1}>
            {series.author}
          </Text>
        </View>

        <View style={styles.ratingRow}>
          <Ionicons name="star" size={12} color={VIDEO_PALETTE.gold} />
          <Text style={styles.ratingText} numberOfLines={1}>
            {series.rating} {series.reviewsCount}
          </Text>
          <Text style={styles.pipeDivider}>|</Text>
          <Ionicons name="eye" size={12} color={VIDEO_PALETTE.green} />
          <Text style={styles.viewsText} numberOfLines={1}>
            {series.views}
          </Text>
        </View>

        <View style={styles.countPill}>
          <View style={styles.countHalf}>
            <Ionicons name="time" size={12} color={VIDEO_PALETTE.green} />
            <Text style={styles.countText} numberOfLines={1}>
              {series.videoCountLabel}
            </Text>
          </View>
          <View style={styles.countDivider} />
          <View style={styles.countHalf}>
            <Ionicons name="play" size={11} color={VIDEO_PALETTE.green} />
            <Text style={styles.countText} numberOfLines={1}>
              {series.totalDurationLabel}
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
}
