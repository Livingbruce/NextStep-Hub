import { Ionicons } from "@expo/vector-icons";
import { Text, TouchableOpacity, View } from "react-native";
import {
  PLAYER_PALETTE,
  audioPlayerStyles as styles,
} from "../../../../../styles/(client)/resources/audioPlayer";

export default function AudioPlayerHeader({
  title = "Now Playing - Audio Guide",
  onCollapse,
  onOpenQueue,
  onMore,
}) {
  return (
    <View style={styles.topBar}>
      <TouchableOpacity
        style={styles.headerIconBtn}
        onPress={onCollapse}
        activeOpacity={0.75}
      >
        <Ionicons name="chevron-down" size={24} color={PLAYER_PALETTE.ink} />
      </TouchableOpacity>

      <Text style={styles.headerTitle} numberOfLines={1}>
        {title}
      </Text>

      <View style={styles.headerRightGroup}>
        <TouchableOpacity
          style={styles.headerIconBtn}
          onPress={onOpenQueue}
          activeOpacity={0.75}
        >
          <Ionicons name="list-outline" size={22} color={PLAYER_PALETTE.ink} />
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.headerIconBtn}
          onPress={onMore}
          activeOpacity={0.75}
        >
          <Ionicons
            name="ellipsis-vertical"
            size={20}
            color={PLAYER_PALETTE.ink}
          />
        </TouchableOpacity>
      </View>
    </View>
  );
}
