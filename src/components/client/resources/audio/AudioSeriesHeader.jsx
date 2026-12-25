import { Ionicons } from "@expo/vector-icons";
import { Image, Text, TouchableOpacity, View } from "react-native";
import {
  AUDIO_PALETTE,
  audioStyles as styles,
} from "../../../../styles/(client)/resources/audio";

export default function AudioSeriesHeader({
  series,
  posterSource,
  onPosterError,
  onPlayAll,
}) {
  return (
    <View style={styles.headerRow}>
      <TouchableOpacity
        style={styles.posterCard}
        activeOpacity={0.9}
        onPress={onPlayAll}
      >
        <Image
          source={posterSource}
          style={styles.posterImage}
          resizeMode="cover"
          onError={onPosterError}
        />
        <View style={styles.posterScrim}>
          <View>
            <Text style={styles.posterHeaderText} numberOfLines={3}>
              THE{"\n"}DISCIPLINED{"\n"}MIND
            </Text>
            <Text style={styles.posterSubText}>Audio Series</Text>
          </View>

          <View style={styles.posterPlayCircle}>
            <Ionicons name="play" size={21} color={AUDIO_PALETTE.white} />
          </View>

          <Text style={styles.posterFooterText}>LISTEN • REFLECT • GROW</Text>
        </View>
      </TouchableOpacity>

      <View style={styles.metaCol}>
        <View style={styles.typePill}>
          <Ionicons name="pulse" size={13} color={AUDIO_PALETTE.white} />
          <Text style={styles.typePillText}>Audio</Text>
        </View>

        <Text style={styles.seriesTitle} numberOfLines={3}>
          {series.title}
        </Text>
        <Text style={styles.seriesSubtitle} numberOfLines={2}>
          {series.subtitle}
        </Text>

        <View style={styles.authorRow}>
          <Ionicons name="person" size={12.5} color={AUDIO_PALETTE.ink} />
          <Text style={styles.authorName} numberOfLines={1}>
            {series.author}
          </Text>
        </View>

        <View style={styles.ratingRow}>
          <Ionicons name="star" size={12.5} color={AUDIO_PALETTE.gold} />
          <Text style={styles.ratingText} numberOfLines={1}>
            {series.rating} {series.reviewsCount}
          </Text>
          <Text style={styles.pipeDivider}>|</Text>
          <Ionicons name="headset" size={12.5} color={AUDIO_PALETTE.ink} />
          <Text style={styles.listensText} numberOfLines={1}>
            {series.listens}
          </Text>
        </View>

        <View style={styles.countPill}>
          <View style={styles.countHalf}>
            <Ionicons
              name="time-outline"
              size={13}
              color={AUDIO_PALETTE.green}
            />
            <Text style={styles.countText} numberOfLines={1}>
              {series.tracksLabel}
            </Text>
          </View>
          <View style={styles.countDivider} />
          <View style={styles.countHalf}>
            <Ionicons
              name="refresh-outline"
              size={13}
              color={AUDIO_PALETTE.green}
            />
            <Text style={styles.countText} numberOfLines={1}>
              {series.durationLabel}
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
}
