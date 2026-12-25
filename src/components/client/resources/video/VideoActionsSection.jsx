import { Ionicons } from "@expo/vector-icons";
import { Text, TouchableOpacity, View } from "react-native";
import {
  VIDEO_PALETTE,
  videoStyles as styles,
} from "../../../../styles/(client)/resources/video";

export default function VideoActionsSection({
  activeMode,
  onWatchNow,
  onDownloadOffline,
  onSelectMode,
}) {
  return (
    <>
      <TouchableOpacity
        style={styles.primaryCtaBtn}
        activeOpacity={0.88}
        onPress={onWatchNow}
      >
        <Ionicons name="play" size={19} color={VIDEO_PALETTE.white} />
        <Text style={styles.primaryCtaText}>Watch Now</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.secondaryOutlineBtn}
        activeOpacity={0.85}
        onPress={onDownloadOffline}
      >
        <Ionicons name="download-outline" size={18} color={VIDEO_PALETTE.ink} />
        <Text style={styles.secondaryOutlineText}>Download for Offline</Text>
      </TouchableOpacity>

      <View style={styles.modeBar}>
        <TouchableOpacity
          style={[
            styles.modeTab,
            activeMode === "read" && styles.modeTabActive,
          ]}
          onPress={() => onSelectMode("read")}
          activeOpacity={0.85}
        >
          <Ionicons
            name="book-outline"
            size={17}
            color={
              activeMode === "read" ? VIDEO_PALETTE.white : VIDEO_PALETTE.ink
            }
          />
          <Text
            style={[
              styles.modeTabText,
              activeMode === "read" && styles.modeTabTextActive,
            ]}
          >
            Read
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.modeTab,
            activeMode === "watch" && styles.modeTabActive,
          ]}
          onPress={() => onSelectMode("watch")}
          activeOpacity={0.85}
        >
          <Ionicons
            name="play"
            size={17}
            color={
              activeMode === "watch" ? VIDEO_PALETTE.white : VIDEO_PALETTE.ink
            }
          />
          <Text
            style={[
              styles.modeTabText,
              activeMode === "watch" && styles.modeTabTextActive,
            ]}
          >
            Watch
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.modeTab,
            activeMode === "listen" && styles.modeTabActive,
          ]}
          onPress={() => onSelectMode("listen")}
          activeOpacity={0.85}
        >
          <Ionicons
            name="stats-chart"
            size={16}
            color={
              activeMode === "listen" ? VIDEO_PALETTE.white : VIDEO_PALETTE.ink
            }
          />
          <Text
            style={[
              styles.modeTabText,
              activeMode === "listen" && styles.modeTabTextActive,
            ]}
          >
            Listen
          </Text>
        </TouchableOpacity>
      </View>
    </>
  );
}
