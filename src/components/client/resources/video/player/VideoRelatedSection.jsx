import { Image, ScrollView, Text, TouchableOpacity, View } from "react-native";
import { videoPlayerStyles as styles } from "../../../../../styles/(client)/resources/videoPlayer";

export default function VideoRelatedSection({ items = [], onSelectVideo }) {
  return (
    <View style={styles.relatedSection}>
      <Text style={styles.relatedHeading}>Related / Upcoming Videos</Text>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.relatedList}
      >
        {items.map((item) => (
          <TouchableOpacity
            key={item.id}
            style={styles.relatedCard}
            activeOpacity={0.88}
            onPress={() => onSelectVideo?.(item)}
          >
            <View style={styles.relatedThumbWrap}>
              <Image
                source={item.thumbnail}
                style={styles.relatedThumb}
                resizeMode="cover"
              />
              <View style={styles.durationPill}>
                <Text style={styles.durationPillText}>{item.duration}</Text>
              </View>
            </View>
            <Text style={styles.relatedTitle} numberOfLines={2}>
              {item.title}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
}
